import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronRight,
  Edit3,
  Layers,
  Loader2,
  PlayCircle,
  Plus,
  Save,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";
import { Card, CardContent } from "../../components/ui/Card";
import AdminSectionHeader from "../../components/admin/AdminSectionHeader";
import AdminStatCard from "../../components/admin/AdminStatCard";
import AdminModal from "../../components/admin/AdminModal";
import AdminTableState from "../../components/admin/AdminTableState";
import { adminApi } from "../../services/adminApi";

const emptyCourseForm = {
  title: "",
  description: "",
};

const emptyModuleForm = {
  title: "",
};

const emptyLessonForm = {
  title: "",
  duration: "",
  videoUrl: "",
};

function ActionButton({
  children,
  onClick,
  variant = "default",
  type = "button",
  disabled = false,
  className = "",
}) {
  const variants = {
    default: "bg-brand-600 hover:bg-brand-500 text-white border-brand-500/40",
    secondary:
      "bg-glass-base hover:bg-glass-hover text-root-fg border-glass-border",
    danger: "bg-red-500/10 hover:bg-red-500/20 text-red-500 border-red-500/20",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition disabled:opacity-60 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

function formatDuration(duration) {
  const value = Number(duration || 0);
  if (!Number.isFinite(value)) return "0 min";
  return `${value} min`;
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [modules, setModules] = useState([]);
  const [lessons, setLessons] = useState([]);

  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingLessons, setLoadingLessons] = useState(false);

  const [courseError, setCourseError] = useState("");
  const [moduleError, setModuleError] = useState("");
  const [lessonError, setLessonError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedModuleId, setSelectedModuleId] = useState("");

  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [lessonModalOpen, setLessonModalOpen] = useState(false);

  const [editingCourse, setEditingCourse] = useState(null);
  const [editingModule, setEditingModule] = useState(null);
  const [editingLesson, setEditingLesson] = useState(null);

  const [courseForm, setCourseForm] = useState(emptyCourseForm);
  const [moduleForm, setModuleForm] = useState(emptyModuleForm);
  const [lessonForm, setLessonForm] = useState(emptyLessonForm);

  const [submittingCourse, setSubmittingCourse] = useState(false);
  const [submittingModule, setSubmittingModule] = useState(false);
  const [submittingLesson, setSubmittingLesson] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const selectedCourse = useMemo(
    () => courses.find((course) => course._id === selectedCourseId) || null,
    [courses, selectedCourseId],
  );

  const selectedModule = useMemo(
    () => modules.find((module) => module._id === selectedModuleId) || null,
    [modules, selectedModuleId],
  );

  const totalLessons = useMemo(
    () =>
      courses.reduce((sum, course) => sum + Number(course.lessonCount || 0), 0),
    [courses],
  );

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    if (selectedCourseId) {
      fetchModules(selectedCourseId);
    } else {
      setModules([]);
      setSelectedModuleId("");
    }
  }, [fetchModules, selectedCourseId]);

  useEffect(() => {
    if (selectedModuleId) {
      fetchLessons(selectedModuleId);
    } else {
      setLessons([]);
    }
  }, [fetchLessons, selectedModuleId]);

  const clearFeedback = () => {
    setActionError("");
    setActionMessage("");
  };

  const extractError = (error, fallback) =>
    error?.response?.data?.message ||
    error?.response?.data?.errors?.[0]?.msg ||
    fallback;

  const fetchCourses = useCallback(async () => {
    try {
      setLoadingCourses(true);
      setCourseError("");
      const response = await adminApi.getCourses();
      const list = response?.data || [];
      setCourses(list);

      if (list.length && !selectedCourseId) {
        setSelectedCourseId(list[0]._id);
      }

      if (!list.length) {
        setSelectedCourseId("");
        setSelectedModuleId("");
      }
    } catch (error) {
      setCourseError(extractError(error, "Failed to load courses."));
    } finally {
      setLoadingCourses(false);
    }
  }, [selectedCourseId]);

  const fetchModules = useCallback(
    async (courseId) => {
      try {
        setLoadingModules(true);
        setModuleError("");
        const response = await adminApi.getModules(courseId);
        const list = response?.data || [];
        setModules(list);

        if (list.length) {
          const stillExists = list.some(
            (item) => item._id === selectedModuleId,
          );
          setSelectedModuleId(stillExists ? selectedModuleId : list[0]._id);
        } else {
          setSelectedModuleId("");
        }
      } catch (error) {
        setModules([]);
        setSelectedModuleId("");
        setModuleError(extractError(error, "Failed to load modules."));
      } finally {
        setLoadingModules(false);
      }
    },
    [selectedModuleId],
  );

  const fetchLessons = useCallback(async (moduleId) => {
    try {
      setLoadingLessons(true);
      setLessonError("");
      const response = await adminApi.getLessons(moduleId);
      setLessons(response?.data || []);
    } catch (error) {
      setLessons([]);
      setLessonError(extractError(error, "Failed to load lessons."));
    } finally {
      setLoadingLessons(false);
    }
  }, []);

  const openCreateCourseModal = () => {
    clearFeedback();
    setEditingCourse(null);
    setCourseForm(emptyCourseForm);
    setCourseModalOpen(true);
  };

  const openEditCourseModal = (course) => {
    clearFeedback();
    setEditingCourse(course);
    setCourseForm({
      title: course.title || "",
      description: course.description || "",
    });
    setCourseModalOpen(true);
  };

  const openCreateModuleModal = () => {
    clearFeedback();
    setEditingModule(null);
    setModuleForm(emptyModuleForm);
    setModuleModalOpen(true);
  };

  const openEditModuleModal = (module) => {
    clearFeedback();
    setEditingModule(module);
    setModuleForm({
      title: module.title || "",
    });
    setModuleModalOpen(true);
  };

  const openCreateLessonModal = () => {
    clearFeedback();
    setEditingLesson(null);
    setLessonForm(emptyLessonForm);
    setLessonModalOpen(true);
  };

  const openEditLessonModal = (lesson) => {
    clearFeedback();
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title || "",
      duration: String(lesson.duration ?? ""),
      videoUrl: lesson.videoUrl || "",
    });
    setLessonModalOpen(true);
  };

  async function handleCourseSubmit(e) {
    e.preventDefault();
    clearFeedback();

    try {
      setSubmittingCourse(true);

      const payload = {
        title: courseForm.title.trim(),
        description: courseForm.description.trim(),
      };

      if (editingCourse?._id) {
        await adminApi.updateCourse(editingCourse._id, payload);
        setActionMessage("Course updated successfully.");
      } else {
        await adminApi.createCourse(payload);
        setActionMessage("Course created successfully.");
      }

      setCourseModalOpen(false);
      await fetchCourses();
    } catch (error) {
      setActionError(extractError(error, "Failed to save course."));
    } finally {
      setSubmittingCourse(false);
    }
  }

  async function handleModuleSubmit(e) {
    e.preventDefault();
    clearFeedback();

    if (!selectedCourseId && !editingModule) {
      setActionError("Select a course before adding a module.");
      return;
    }

    try {
      setSubmittingModule(true);

      const payload = editingModule
        ? { title: moduleForm.title.trim(), courseId: selectedCourseId }
        : { title: moduleForm.title.trim(), courseId: selectedCourseId };

      if (editingModule?._id) {
        await adminApi.updateModule(editingModule._id, payload);
        setActionMessage("Module updated successfully.");
      } else {
        await adminApi.createModule(payload);
        setActionMessage("Module created successfully.");
      }

      setModuleModalOpen(false);
      await fetchModules(selectedCourseId);
      await fetchCourses();
    } catch (error) {
      setActionError(extractError(error, "Failed to save module."));
    } finally {
      setSubmittingModule(false);
    }
  }

  async function handleLessonSubmit(e) {
    e.preventDefault();
    clearFeedback();

    if (!selectedModuleId && !editingLesson) {
      setActionError("Select a module before adding a lesson.");
      return;
    }

    try {
      setSubmittingLesson(true);

      const payload = {
        moduleId: selectedModuleId,
        title: lessonForm.title.trim(),
        duration: Number(lessonForm.duration),
        videoUrl: lessonForm.videoUrl.trim(),
      };

      if (editingLesson?._id) {
        await adminApi.updateLesson(editingLesson._id, payload);
        setActionMessage("Lesson updated successfully.");
      } else {
        await adminApi.createLesson(payload);
        setActionMessage("Lesson created successfully.");
      }

      setLessonModalOpen(false);
      await fetchLessons(selectedModuleId);
      await fetchModules(selectedCourseId);
      await fetchCourses();
    } catch (error) {
      setActionError(extractError(error, "Failed to save lesson."));
    } finally {
      setSubmittingLesson(false);
    }
  }

  async function handleDeleteCourse(course) {
    clearFeedback();
    const confirmed = window.confirm(
      `Delete "${course.title}" and all related modules and lessons?`,
    );
    if (!confirmed) return;

    try {
      await adminApi.deleteCourse(course._id);
      setActionMessage("Course deleted successfully.");

      const remaining = courses.filter((item) => item._id !== course._id);
      setCourses(remaining);

      if (selectedCourseId === course._id) {
        setSelectedCourseId(remaining[0]?._id || "");
        setSelectedModuleId("");
        setLessons([]);
      }

      await fetchCourses();
    } catch (error) {
      setActionError(extractError(error, "Failed to delete course."));
    }
  }

  async function handleDeleteModule(module) {
    clearFeedback();
    const confirmed = window.confirm(
      `Delete "${module.title}" and all related lessons?`,
    );
    if (!confirmed) return;

    try {
      await adminApi.deleteModule(module._id);
      setActionMessage("Module deleted successfully.");
      await fetchModules(selectedCourseId);
      await fetchCourses();
    } catch (error) {
      setActionError(extractError(error, "Failed to delete module."));
    }
  }

  async function handleDeleteLesson(lesson) {
    clearFeedback();
    const confirmed = window.confirm(`Delete lesson "${lesson.title}"?`);
    if (!confirmed) return;

    try {
      await adminApi.deleteLesson(lesson._id);
      setActionMessage("Lesson deleted successfully.");
      await fetchLessons(selectedModuleId);
      await fetchModules(selectedCourseId);
      await fetchCourses();
    } catch (error) {
      setActionError(extractError(error, "Failed to delete lesson."));
    }
  }

  async function handleVideoUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    clearFeedback();

    try {
      setUploadingVideo(true);
      const response = await adminApi.uploadVideo(file);
      const secureUrl = response?.data?.secure_url || "";
      const duration = response?.data?.duration;

      setLessonForm((prev) => ({
        ...prev,
        videoUrl: secureUrl,
        duration:
          prev.duration || duration === null || duration === undefined
            ? prev.duration
            : String(Math.round(Number(duration) / 60)),
      }));

      setActionMessage("Video uploaded successfully.");
    } catch (error) {
      setActionError(extractError(error, "Video upload failed."));
    } finally {
      setUploadingVideo(false);
      event.target.value = "";
    }
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 pb-12 w-full">
        <AdminSectionHeader
          icon={BookOpen}
          title="Courses Management"
          description="Create and maintain the full learning structure from courses to modules and lessons, including Cloudinary-hosted video lessons."
          actions={
            <ActionButton onClick={openCreateCourseModal}>
              <Plus className="h-4 w-4" />
              Add Course
            </ActionButton>
          }
        />

        {(actionMessage || actionError) && (
          <div
            className={`rounded-2xl border px-5 py-4 text-sm font-semibold ${
              actionError
                ? "border-red-500/20 bg-red-500/10 text-red-500"
                : "border-green-500/20 bg-green-500/10 text-green-500"
            }`}
          >
            {actionError || actionMessage}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <AdminStatCard
            title="Total Courses"
            value={courses.length}
            subtitle="Published course containers"
            icon={<BookOpen className="h-7 w-7" />}
            accent="brand"
          />
          <AdminStatCard
            title="Total Modules"
            value={courses.reduce(
              (sum, course) => sum + Number(course.moduleCount || 0),
              0,
            )}
            subtitle="Structured topic groups"
            icon={<Layers className="h-7 w-7" />}
            accent="cyan"
          />
          <AdminStatCard
            title="Total Lessons"
            value={totalLessons}
            subtitle="Video learning units"
            icon={<Video className="h-7 w-7" />}
            accent="purple"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          <Card className="xl:col-span-4">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b border-glass-border px-6 py-5">
                <div>
                  <h2 className="text-xl font-extrabold text-root-fg">
                    Courses
                  </h2>
                  <p className="text-sm text-text-muted font-medium">
                    Select a course to manage its content.
                  </p>
                </div>
                <ActionButton
                  variant="secondary"
                  className="px-3 py-2"
                  onClick={openCreateCourseModal}
                >
                  <Plus className="h-4 w-4" />
                </ActionButton>
              </div>

              <div className="max-h-160 overflow-y-auto p-4 space-y-3">
                {loadingCourses ? (
                  <div className="flex items-center justify-center py-16 text-text-muted">
                    <Loader2 className="mr-2 h-6 w-6 animate-spin text-brand-500" />
                    Loading courses...
                  </div>
                ) : courseError ? (
                  <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm font-semibold text-red-500">
                    {courseError}
                  </div>
                ) : courses.length === 0 ? (
                  <div className="rounded-2xl border border-glass-border bg-glass-base p-6 text-center">
                    <p className="font-bold text-root-fg">No courses yet</p>
                    <p className="mt-1 text-sm text-text-muted">
                      Create your first course to begin structuring content.
                    </p>
                  </div>
                ) : (
                  courses.map((course) => {
                    const active = selectedCourseId === course._id;
                    return (
                      <button
                        key={course._id}
                        type="button"
                        onClick={() => {
                          clearFeedback();
                          setSelectedCourseId(course._id);
                        }}
                        className={`w-full rounded-2xl border p-4 text-left transition ${
                          active
                            ? "border-brand-500/40 bg-brand-500/10 shadow-[0_0_20px_rgba(var(--brand-500),0.15)]"
                            : "border-glass-border bg-glass-base hover:bg-glass-hover"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-extrabold text-root-fg">
                              {course.title}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-sm text-text-muted">
                              {course.description}
                            </p>
                          </div>
                          <ChevronRight
                            className={`h-5 w-5 shrink-0 ${
                              active ? "text-brand-500" : "text-text-subtle"
                            }`}
                          />
                        </div>

                        <div className="mt-4 flex items-center gap-3 text-xs font-bold uppercase tracking-wide text-text-subtle">
                          <span>{course.moduleCount || 0} modules</span>
                          <span>•</span>
                          <span>{course.lessonCount || 0} lessons</span>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <ActionButton
                            variant="secondary"
                            className="px-3 py-2 text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditCourseModal(course);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </ActionButton>
                          <ActionButton
                            variant="danger"
                            className="px-3 py-2 text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCourse(course);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </ActionButton>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="xl:col-span-3">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b border-glass-border px-6 py-5">
                <div>
                  <h2 className="text-xl font-extrabold text-root-fg">
                    Modules
                  </h2>
                  <p className="text-sm text-text-muted font-medium">
                    {selectedCourse
                      ? `Inside ${selectedCourse.title}`
                      : "Choose a course first"}
                  </p>
                </div>
                <ActionButton
                  variant="secondary"
                  className="px-3 py-2"
                  disabled={!selectedCourseId}
                  onClick={openCreateModuleModal}
                >
                  <Plus className="h-4 w-4" />
                </ActionButton>
              </div>

              <div className="max-h-160 overflow-y-auto p-4 space-y-3">
                {loadingModules ? (
                  <div className="flex items-center justify-center py-16 text-text-muted">
                    <Loader2 className="mr-2 h-6 w-6 animate-spin text-cyan-500" />
                    Loading modules...
                  </div>
                ) : moduleError ? (
                  <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm font-semibold text-red-500">
                    {moduleError}
                  </div>
                ) : !selectedCourseId ? (
                  <div className="rounded-2xl border border-glass-border bg-glass-base p-6 text-center text-sm text-text-muted">
                    Select a course to view its modules.
                  </div>
                ) : modules.length === 0 ? (
                  <div className="rounded-2xl border border-glass-border bg-glass-base p-6 text-center">
                    <p className="font-bold text-root-fg">No modules yet</p>
                    <p className="mt-1 text-sm text-text-muted">
                      Add the first module for this course.
                    </p>
                  </div>
                ) : (
                  modules.map((module) => {
                    const active = selectedModuleId === module._id;
                    return (
                      <button
                        key={module._id}
                        type="button"
                        onClick={() => {
                          clearFeedback();
                          setSelectedModuleId(module._id);
                        }}
                        className={`w-full rounded-2xl border p-4 text-left transition ${
                          active
                            ? "border-cyan-500/40 bg-cyan-500/10"
                            : "border-glass-border bg-glass-base hover:bg-glass-hover"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-extrabold text-root-fg">
                              {module.title}
                            </h3>
                            <p className="mt-1 text-xs font-bold uppercase tracking-wide text-text-subtle">
                              {module.lessonCount || 0} lessons
                            </p>
                          </div>
                          <Layers
                            className={`h-5 w-5 shrink-0 ${
                              active ? "text-cyan-500" : "text-text-subtle"
                            }`}
                          />
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <ActionButton
                            variant="secondary"
                            className="px-3 py-2 text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModuleModal(module);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </ActionButton>
                          <ActionButton
                            variant="danger"
                            className="px-3 py-2 text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteModule(module);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </ActionButton>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="xl:col-span-5">
            <CardContent className="p-0">
              <div className="flex flex-col gap-4 border-b border-glass-border px-6 py-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-xl font-extrabold text-root-fg">
                    Lessons
                  </h2>
                  <p className="text-sm text-text-muted font-medium">
                    {selectedModule
                      ? `Inside ${selectedModule.title}`
                      : "Choose a module first"}
                  </p>
                </div>
                <ActionButton
                  variant="secondary"
                  disabled={!selectedModuleId}
                  onClick={openCreateLessonModal}
                >
                  <Plus className="h-4 w-4" />
                  Add Lesson
                </ActionButton>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-glass-border/50 bg-glass-base/30 text-xs uppercase tracking-widest text-text-subtle">
                      <th className="px-6 py-4 font-bold">Lesson</th>
                      <th className="px-6 py-4 font-bold">Duration</th>
                      <th className="px-6 py-4 font-bold">Video</th>
                      <th className="px-6 py-4 font-bold text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <AdminTableState
                      loading={loadingLessons}
                      error={lessonError}
                      isEmpty={
                        !loadingLessons && !lessonError && lessons.length === 0
                      }
                      emptyTitle={
                        selectedModuleId
                          ? "No lessons yet"
                          : "No module selected"
                      }
                      emptyDescription={
                        selectedModuleId
                          ? "Add the first lesson and upload a video for this module."
                          : "Select a module from the middle column to manage lessons."
                      }
                      colSpan={4}
                    />

                    {!loadingLessons &&
                      !lessonError &&
                      lessons.map((lesson) => (
                        <tr
                          key={lesson._id}
                          className="border-b border-glass-border/20 align-top"
                        >
                          <td className="px-6 py-5">
                            <div className="flex items-start gap-3">
                              <div className="mt-0.5 rounded-xl bg-brand-500/10 p-2 text-brand-500">
                                <PlayCircle className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-root-fg">
                                  {lesson.title}
                                </p>
                                <p className="mt-1 break-all text-xs text-text-muted">
                                  {lesson.videoUrl}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-sm font-semibold text-root-fg">
                            {formatDuration(lesson.duration)}
                          </td>
                          <td className="px-6 py-5">
                            {lesson.videoUrl ? (
                              <a
                                href={lesson.videoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 rounded-xl border border-glass-border bg-glass-base px-3 py-2 text-xs font-bold text-cyan-500 transition hover:bg-glass-hover"
                              >
                                <Video className="h-3.5 w-3.5" />
                                Preview
                              </a>
                            ) : (
                              <span className="text-sm text-text-muted">
                                No video
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex justify-end gap-2">
                              <ActionButton
                                variant="secondary"
                                className="px-3 py-2 text-xs"
                                onClick={() => openEditLessonModal(lesson)}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Edit
                              </ActionButton>
                              <ActionButton
                                variant="danger"
                                className="px-3 py-2 text-xs"
                                onClick={() => handleDeleteLesson(lesson)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </ActionButton>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        <AdminModal
          open={courseModalOpen}
          onClose={() => setCourseModalOpen(false)}
          title={editingCourse ? "Edit Course" : "Add Course"}
          description="Manage the top-level course metadata shown in the admin dashboard."
          footer={
            <>
              <ActionButton
                variant="secondary"
                onClick={() => setCourseModalOpen(false)}
              >
                <X className="h-4 w-4" />
                Cancel
              </ActionButton>
              <ActionButton
                type="submit"
                form="course-form"
                disabled={submittingCourse}
              >
                {submittingCourse ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {editingCourse ? "Update Course" : "Create Course"}
              </ActionButton>
            </>
          }
        >
          <form
            id="course-form"
            onSubmit={handleCourseSubmit}
            className="space-y-5"
          >
            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                Course Title
              </label>
              <input
                type="text"
                value={courseForm.title}
                onChange={(e) =>
                  setCourseForm((prev) => ({ ...prev, title: e.target.value }))
                }
                required
                className="w-full rounded-2xl border border-glass-border bg-glass-base px-4 py-3 text-root-fg outline-none transition focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50"
                placeholder="e.g. Python Basics"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                Description
              </label>
              <textarea
                value={courseForm.description}
                onChange={(e) =>
                  setCourseForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                required
                rows={5}
                className="w-full rounded-2xl border border-glass-border bg-glass-base px-4 py-3 text-root-fg outline-none transition focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50"
                placeholder="Write a concise course description..."
              />
            </div>
          </form>
        </AdminModal>

        <AdminModal
          open={moduleModalOpen}
          onClose={() => setModuleModalOpen(false)}
          title={editingModule ? "Edit Module" : "Add Module"}
          description="Modules are nested inside the currently selected course."
          footer={
            <>
              <ActionButton
                variant="secondary"
                onClick={() => setModuleModalOpen(false)}
              >
                <X className="h-4 w-4" />
                Cancel
              </ActionButton>
              <ActionButton
                type="submit"
                form="module-form"
                disabled={submittingModule || !selectedCourseId}
              >
                {submittingModule ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {editingModule ? "Update Module" : "Create Module"}
              </ActionButton>
            </>
          }
        >
          <form
            id="module-form"
            onSubmit={handleModuleSubmit}
            className="space-y-5"
          >
            <div className="rounded-2xl border border-glass-border bg-glass-base p-4">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                Parent Course
              </p>
              <p className="mt-2 text-base font-bold text-root-fg">
                {selectedCourse?.title || "No course selected"}
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                Module Title
              </label>
              <input
                type="text"
                value={moduleForm.title}
                onChange={(e) =>
                  setModuleForm((prev) => ({ ...prev, title: e.target.value }))
                }
                required
                className="w-full rounded-2xl border border-glass-border bg-glass-base px-4 py-3 text-root-fg outline-none transition focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50"
                placeholder="e.g. Introduction to Trees"
              />
            </div>
          </form>
        </AdminModal>

        <AdminModal
          open={lessonModalOpen}
          onClose={() => setLessonModalOpen(false)}
          title={editingLesson ? "Edit Lesson" : "Add Lesson"}
          description="Create video-based lessons inside the currently selected module."
          footer={
            <>
              <ActionButton
                variant="secondary"
                onClick={() => setLessonModalOpen(false)}
              >
                <X className="h-4 w-4" />
                Cancel
              </ActionButton>
              <ActionButton
                type="submit"
                form="lesson-form"
                disabled={submittingLesson || !selectedModuleId}
              >
                {submittingLesson ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {editingLesson ? "Update Lesson" : "Create Lesson"}
              </ActionButton>
            </>
          }
        >
          <form
            id="lesson-form"
            onSubmit={handleLessonSubmit}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-glass-border bg-glass-base p-4">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                  Parent Course
                </p>
                <p className="mt-2 text-base font-bold text-root-fg">
                  {selectedCourse?.title || "No course selected"}
                </p>
              </div>

              <div className="rounded-2xl border border-glass-border bg-glass-base p-4">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                  Parent Module
                </p>
                <p className="mt-2 text-base font-bold text-root-fg">
                  {selectedModule?.title || "No module selected"}
                </p>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                Lesson Title
              </label>
              <input
                type="text"
                value={lessonForm.title}
                onChange={(e) =>
                  setLessonForm((prev) => ({ ...prev, title: e.target.value }))
                }
                required
                className="w-full rounded-2xl border border-glass-border bg-glass-base px-4 py-3 text-root-fg outline-none transition focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50"
                placeholder="e.g. Binary Search Trees Overview"
              />
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={lessonForm.duration}
                  onChange={(e) =>
                    setLessonForm((prev) => ({
                      ...prev,
                      duration: e.target.value,
                    }))
                  }
                  required
                  className="w-full rounded-2xl border border-glass-border bg-glass-base px-4 py-3 text-root-fg outline-none transition focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50"
                  placeholder="12"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                  Upload Video
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-glass-border bg-glass-base px-4 py-3 text-sm font-bold text-root-fg transition hover:bg-glass-hover">
                  {uploadingVideo ? (
                    <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
                  ) : (
                    <Upload className="h-4 w-4 text-brand-500" />
                  )}
                  {uploadingVideo ? "Uploading..." : "Upload to Cloudinary"}
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={handleVideoUpload}
                    disabled={uploadingVideo}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                Video URL
              </label>
              <input
                type="url"
                value={lessonForm.videoUrl}
                onChange={(e) =>
                  setLessonForm((prev) => ({
                    ...prev,
                    videoUrl: e.target.value,
                  }))
                }
                required
                className="w-full rounded-2xl border border-glass-border bg-glass-base px-4 py-3 text-root-fg outline-none transition focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/50"
                placeholder="https://res.cloudinary.com/..."
              />
            </div>

            {lessonForm.videoUrl ? (
              <div className="rounded-2xl border border-glass-border bg-glass-base p-4">
                <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-text-muted">
                  Video Preview
                </p>
                <video
                  controls
                  src={lessonForm.videoUrl}
                  className="w-full rounded-2xl border border-glass-border bg-black/30"
                />
              </div>
            ) : null}
          </form>
        </AdminModal>
      </div>
    </DashboardLayout>
  );
}
