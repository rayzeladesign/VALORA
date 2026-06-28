import { rtdb } from "./firebase";
import { ref, set, onValue, remove, get } from "firebase/database";

export type CallState = "idle" | "calling" | "incoming" | "connected";

export interface CallSession {
  callerId: string;
  receiverId: string;
  offer?: RTCSessionDescriptionInit;
  answer?: RTCSessionDescriptionInit;
  status: "calling" | "answered" | "rejected" | "ended";
}

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export class VoiceCall {
  private pc: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private callRef: ReturnType<typeof ref> | null = null;
  private iceCandidateUnsubs: (() => void)[] = [];

  public onStateChange: (state: CallState) => void = () => {};
  public onRemoteStream: (stream: MediaStream) => void = () => {};

  private roomId(a: string, b: string) {
    return [a, b].sort().join("_");
  }

  async startCall(callerName: string, receiverName: string) {
    const room = this.roomId(callerName, receiverName);
    this.callRef = ref(rtdb, `calls/${room}`);

    // Tulis session dulu
    await set(this.callRef, {
      callerId: callerName,
      receiverId: receiverName,
      status: "calling",
    } as CallSession);

    this.onStateChange("calling");

    // Setup peer connection
    this.pc = new RTCPeerConnection(ICE_SERVERS);
    this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.localStream.getTracks().forEach(t => this.pc!.addTrack(t, this.localStream!));

    // Remote stream
    this.pc.ontrack = e => this.onRemoteStream(e.streams[0]);

    // ICE candidates caller → Firebase
    this.pc.onicecandidate = async e => {
      if (e.candidate) {
        const candRef = ref(rtdb, `calls/${room}/callerCandidates/${Date.now()}`);
        await set(candRef, e.candidate.toJSON());
      }
    };

    // Create offer
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    await set(ref(rtdb, `calls/${room}/offer`), { type: offer.type, sdp: offer.sdp });

    // Listen for answer
    const answerRef = ref(rtdb, `calls/${room}/answer`);
    const unsubAnswer = onValue(answerRef, async snap => {
      if (snap.val() && !this.pc!.remoteDescription) {
        await this.pc!.setRemoteDescription(new RTCSessionDescription(snap.val()));
        this.onStateChange("connected");
      }
    });
    this.iceCandidateUnsubs.push(unsubAnswer);

    // Listen for receiver ICE candidates
    const receiverCandRef = ref(rtdb, `calls/${room}/receiverCandidates`);
    const unsubCand = onValue(receiverCandRef, snap => {
      snap.forEach(child => {
        this.pc?.addIceCandidate(new RTCIceCandidate(child.val())).catch(() => {});
      });
    });
    this.iceCandidateUnsubs.push(unsubCand);

    // Listen for rejection/end
    const statusRef = ref(rtdb, `calls/${room}/status`);
    const unsubStatus = onValue(statusRef, snap => {
      const status = snap.val();
      if (status === "rejected" || status === "ended") {
        this.hangup(callerName, receiverName, false);
      }
    });
    this.iceCandidateUnsubs.push(unsubStatus);
  }

  async answerCall(callerName: string, receiverName: string) {
    const room = this.roomId(callerName, receiverName);
    this.callRef = ref(rtdb, `calls/${room}`);

    this.pc = new RTCPeerConnection(ICE_SERVERS);
    this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.localStream.getTracks().forEach(t => this.pc!.addTrack(t, this.localStream!));

    this.pc.ontrack = e => this.onRemoteStream(e.streams[0]);

    this.pc.onicecandidate = async e => {
      if (e.candidate) {
        const candRef = ref(rtdb, `calls/${room}/receiverCandidates/${Date.now()}`);
        await set(candRef, e.candidate.toJSON());
      }
    };

    // Get offer
    const offerSnap = await get(ref(rtdb, `calls/${room}/offer`));
    await this.pc.setRemoteDescription(new RTCSessionDescription(offerSnap.val()));

    // Create answer
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    await set(ref(rtdb, `calls/${room}/answer`), { type: answer.type, sdp: answer.sdp });
    await set(ref(rtdb, `calls/${room}/status`), "answered");

    // Listen for caller ICE candidates
    const callerCandRef = ref(rtdb, `calls/${room}/callerCandidates`);
    const unsubCand = onValue(callerCandRef, snap => {
      snap.forEach(child => {
        this.pc?.addIceCandidate(new RTCIceCandidate(child.val())).catch(() => {});
      });
    });
    this.iceCandidateUnsubs.push(unsubCand);

    // Listen for end
    const statusRef = ref(rtdb, `calls/${room}/status`);
    const unsubStatus = onValue(statusRef, snap => {
      if (snap.val() === "ended") {
        this.hangup(callerName, receiverName, false);
      }
    });
    this.iceCandidateUnsubs.push(unsubStatus);

    this.onStateChange("connected");
  }

  async rejectCall(callerName: string, receiverName: string) {
    const room = this.roomId(callerName, receiverName);
    await set(ref(rtdb, `calls/${room}/status`), "rejected");
    this.cleanup();
    this.onStateChange("idle");
  }

  async hangup(callerName: string, receiverName: string, writeToDb = true) {
    if (writeToDb) {
      const room = this.roomId(callerName, receiverName);
      await set(ref(rtdb, `calls/${room}/status`), "ended");
      setTimeout(() => remove(ref(rtdb, `calls/${room}`)), 2000);
    }
    this.cleanup();
    this.onStateChange("idle");
  }

  toggleMute(): boolean {
    if (!this.localStream) return false;
    const track = this.localStream.getAudioTracks()[0];
    if (!track) return false;
    track.enabled = !track.enabled;
    return !track.enabled; // returns true if muted
  }

  private cleanup() {
    this.iceCandidateUnsubs.forEach(u => u());
    this.iceCandidateUnsubs = [];
    this.localStream?.getTracks().forEach(t => t.stop());
    this.localStream = null;
    this.pc?.close();
    this.pc = null;
  }
}
