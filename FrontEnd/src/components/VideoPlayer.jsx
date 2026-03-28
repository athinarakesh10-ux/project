import React, { useRef, useEffect, useMemo, useState } from "react";
import { motion as Motion } from "framer-motion";
import { Activity, Play, Camera, CameraOff } from "lucide-react";
import { learningApi } from "../services/api";

const getStoredUserId = () =>
  sessionStorage.getItem("userId") || localStorage.getItem("userId") || "";

export default function VideoPlayer({ lesson, nextLesson }) {
  const videoRef = useRef(null);
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const captureIntervalRef = useRef(null);
  const isWebcamActiveRef = useRef(false);
  const lastTrackedMinuteRef = useRef(0);
  const lastEmotionLoggedAtRef = useRef(0);
  const authenticatedUserIdRef = useRef("");

  const [currentEmotion, setCurrentEmotion] = useState("Neutral");
  const [webcamEnabled, setWebcamEnabled] = useState(false);

  const lessonEmotion = useMemo(
    () => lesson?.emotionTag || "Neutral",
    [lesson?.emotionTag],
  );

  useEffect(() => {
    authenticatedUserIdRef.current = getStoredUserId();
    lastTrackedMinuteRef.current = 0;
    lastEmotionLoggedAtRef.current = 0;

    if (videoRef.current && lesson) {
      videoRef.current.load();
      // The play() action will trigger onPlay which handles the webcam locally
      videoRef.current
        .play()
        .catch((e) => console.log("Autoplay prevented:", e));
    }
  }, [lesson]);

  useEffect(() => {
    setCurrentEmotion(lessonEmotion);
  }, [lessonEmotion]);

  const syncActivity = async (completed = false) => {
    const lessonId = lesson?._id || lesson?.id;
    if (!lessonId || !videoRef.current || !authenticatedUserIdRef.current)
      return;

    const watchedMinutes = Number(videoRef.current.currentTime || 0) / 60;
    const effectiveCompleted =
      Boolean(completed) ||
      (Number(lesson?.duration || 0) > 0 &&
        watchedMinutes >= Number(lesson.duration || 0));

    await learningApi.trackActivity(
      lessonId,
      watchedMinutes,
      effectiveCompleted,
    );
    lastTrackedMinuteRef.current = watchedMinutes;
  };

  const maybeSyncProgress = async () => {
    if (!videoRef.current) return;

    const currentMinute = Number(videoRef.current.currentTime || 0) / 60;
    if (currentMinute - lastTrackedMinuteRef.current >= 0.25) {
      await syncActivity(false);
    }
  };

  const startWebcam = async () => {
    try {
      if (isWebcamActiveRef.current) return;
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      if (webcamRef.current) {
        webcamRef.current.srcObject = stream;
      }
      setWebcamEnabled(true);
      isWebcamActiveRef.current = true;

      // Start capturing frames every 3 seconds for emotion analysis
      captureIntervalRef.current = setInterval(captureFrame, 3000);
      console.log("[Webcam] Started");
    } catch (err) {
      console.error("Error accessing webcam:", err);
    }
  };

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (captureIntervalRef.current) {
      clearInterval(captureIntervalRef.current);
      captureIntervalRef.current = null;
    }
    setWebcamEnabled(false);
    isWebcamActiveRef.current = false;
    console.log("[Webcam] Stopped");
  };

  const captureFrame = async () => {
    // Only capture if webcam is active
    if (!isWebcamActiveRef.current || !webcamRef.current || !canvasRef.current)
      return;

    const video = webcamRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    // Fixed snapshot dimension for faster processing
    canvas.width = 320;
    canvas.height = 240;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const base64Image = canvas.toDataURL("image/jpeg").split(",")[1];

    try {
      const res = await learningApi.analyzeEmotion(base64Image);
      if (
        res &&
        res.emotion &&
        res.emotion !== "no_face" &&
        res.emotion !== "error"
      ) {
        const titleCaseEmo =
          res.emotion.charAt(0).toUpperCase() + res.emotion.slice(1);
        setCurrentEmotion(titleCaseEmo);

        const lessonId = lesson?._id || lesson?.id;
        const now = Date.now();
        if (
          lessonId &&
          authenticatedUserIdRef.current &&
          now - lastEmotionLoggedAtRef.current >= 2500
        ) {
          lastEmotionLoggedAtRef.current = now;
          await learningApi.trackEmotion(
            lessonId,
            res.emotion,
            new Date().toISOString(),
          );
        }
      }
    } catch (err) {
      console.error("Emotion analysis failed via api:", err);
    }
  };

  const handlePlay = () => {
    startWebcam();
  };

  const handlePauseOrEnd = async () => {
    stopWebcam();
    await syncActivity(false);
  };

  const handleEnded = async () => {
    stopWebcam();
    await syncActivity(true);
    if (nextLesson) nextLesson();
  };

  // Cleanup on unmount or lesson change
  useEffect(() => {
    const currentVideo = videoRef.current;

    return () => {
      stopWebcam();
      const lessonId = lesson?._id || lesson?.id;
      if (lessonId && authenticatedUserIdRef.current && currentVideo) {
        const watchedMinutes = Number(currentVideo.currentTime || 0) / 60;
        learningApi
          .trackActivity(
            lessonId,
            Math.max(0, watchedMinutes),
            Number(lesson?.duration || 0) > 0 &&
              watchedMinutes >= Number(lesson.duration || 0),
          )
          .catch((error) => {
            console.error("[Tracking] Final activity sync failed:", error);
          });
      }
    };
  }, [lesson]);

  if (!lesson) {
    return (
      <div className="flex-1 glass-card rounded-3xl border border-glass-border flex flex-col justify-center items-center text-center p-8 bg-glass-base shadow-sm">
        <div className="w-16 h-16 rounded-full border border-glass-border flex items-center justify-center bg-glass-hover mb-4">
          <Play className="w-8 h-8 text-text-subtle ml-1" />
        </div>
        <h2 className="text-2xl font-bold text-root-fg">
          Select a lesson to begin
        </h2>
        <p className="text-text-muted mt-2">
          Choose a lesson from the left sidebar to start learning.
        </p>
      </div>
    );
  }

  // Live styling based on the current analyzed emotion
  const emotionStyle = ["Focused", "Happy", "Surprise"].includes(currentEmotion)
    ? "bg-green-500/20 text-green-500 border-green-500/30"
    : ["Stressed", "Sad", "Fear", "Angry", "Disgust"].includes(currentEmotion)
      ? "bg-orange-500/20 text-orange-500 border-orange-500/30"
      : "bg-cyan-500/20 text-cyan-500 border-cyan-500/30";

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 relative">
      {/* Video Viewport */}
      <Motion.div
        key={lesson.id}
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="glass-card rounded-3xl overflow-hidden border border-glass-border shadow-xl bg-black relative shrink-0"
      >
        <video
          ref={videoRef}
          controls
          onPlay={handlePlay}
          onPause={handlePauseOrEnd}
          onEnded={handleEnded}
          onTimeUpdate={maybeSyncProgress}
          className="w-full aspect-video object-cover"
          poster="https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=1600&q=80"
        >
          {lesson.videoUrl ? (
            <source src={lesson.videoUrl} type="video/mp4" />
          ) : null}
          Your browser does not support HTML5 video.
        </video>

        {/* Soft bottom gradient */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-black/60 to-transparent pointer-events-none" />
      </Motion.div>

      {/* Picture-in-Picture Webcam View */}
      <div
        className={`absolute bottom-32 right-6 w-28 md:w-40 aspect-video rounded-2xl overflow-hidden border-2 shadow-[0_0_25px_rgba(0,0,0,0.5)] transition-all duration-700 z-20 pointer-events-none
         ${webcamEnabled ? "opacity-100 translate-y-0 border-brand-500/60 shadow-brand-500/20" : "opacity-0 translate-y-8 border-transparent"}`}
      >
        <video
          ref={webcamRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover transform -scale-x-100 bg-gray-900"
        />
        <div className="absolute top-2 right-2 bg-black/60 p-1.5 rounded-lg backdrop-blur-md">
          {webcamEnabled ? (
            <Camera className="w-3.5 h-3.5 text-brand-500 animate-pulse" />
          ) : (
            <CameraOff className="w-3.5 h-3.5 text-red-500" />
          )}
        </div>
        <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-0.5 rounded backdrop-blur-md">
          <span className="text-[10px] font-bold text-white uppercase tracking-wider">
            Live Scan
          </span>
        </div>
      </div>

      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Metadata Panel */}
      <Motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mt-6 flex-1 bg-glass-base border border-glass-border rounded-3xl p-6 lg:p-8 flex flex-col gap-4 overflow-y-auto custom-scrollbar relative overflow-hidden group shadow-sm hover:shadow-md transition-shadow"
      >
        <div className="absolute top-0 right-0 w-48 h-48 bg-brand-500/5 blur-[50px] pointer-events-none group-hover:bg-brand-500/10 transition-colors duration-700" />

        <div className="relative z-10 flex justify-between items-start gap-4 flex-wrap pb-4 border-b border-glass-border/50">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-root-fg tracking-tight">
              {lesson.title}
            </h1>
            <div className="flex items-center gap-4 mt-3">
              <span className="text-sm font-semibold text-text-subtle bg-panel-bg px-3 py-1 rounded-md border border-glass-border">
                Duration: {lesson.duration}
              </span>
              <span className="text-sm font-semibold text-text-subtle bg-panel-bg px-3 py-1 rounded-md border border-glass-border/30 flex items-center gap-1.5">
                <Camera
                  className={`w-3.5 h-3.5 ${webcamEnabled ? "text-brand-500" : "text-text-muted"}`}
                />
                {webcamEnabled ? "Monitoring" : "Standby"}
              </span>
            </div>
          </div>

          <div
            className={`px-4 py-2 rounded-xl border text-sm font-bold flex items-center gap-2 uppercase tracking-wider shrink-0 shadow-sm transition-colors duration-500 ${emotionStyle}`}
          >
            <Activity
              className={`${webcamEnabled ? "animate-pulse" : ""} w-5 h-5`}
            />{" "}
            {currentEmotion}
          </div>
        </div>

        <p className="relative z-10 text-text-muted leading-relaxed font-medium mt-2">
          {lesson.description ||
            "In this module, you will cover essential techniques. Ensure you closely follow the examples and apply the concepts dynamically to maximize retention."}
        </p>
      </Motion.div>
    </div>
  );
}
