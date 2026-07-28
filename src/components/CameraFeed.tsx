import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

interface CameraFeedProps {
  active: boolean;
}

export const CameraFeed = forwardRef<HTMLVideoElement, CameraFeedProps>(
  function CameraFeed({ active }, ref) {
    const videoRef = useRef<HTMLVideoElement>(null);

    useImperativeHandle(ref, () => videoRef.current as HTMLVideoElement);

    useEffect(() => {
      if (!active) {
        const video = videoRef.current;
        if (video?.srcObject) {
          (video.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
          video.srcObject = null;
        }
        return;
      }

      let stream: MediaStream | null = null;
      let cancelled = false;

      async function start() {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
            audio: false,
          });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          const video = videoRef.current;
          if (!video) return;
          video.srcObject = stream;
          video.muted = true;
          video.playsInline = true;
          await video.play().catch(() => {
            /* autoplay may be blocked briefly; muted should allow it */
          });
        } catch {
          /* permissions denied — parent shows error from analysis hooks */
        }
      }

      void start();

      return () => {
        cancelled = true;
        stream?.getTracks().forEach((t) => t.stop());
        if (videoRef.current) videoRef.current.srcObject = null;
      };
    }, [active]);

    return (
      <div className="camera-feed">
        <video ref={videoRef} autoPlay playsInline muted className="camera-video" />
        {!active && <div className="camera-overlay">Camera off</div>}
      </div>
    );
  }
);
