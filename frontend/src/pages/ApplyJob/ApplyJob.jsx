import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import { Badge, Button, Container, Input } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import cn from "../../utils/cn";
import formatLabel from "../../utils/formatLabel";
import { useAuth } from "../../contexts/AuthContext";
import apiClient from "../../utils/axiosConfig";
import { userAPI } from "../../utils/apiServices";
import { getStartupDetailPath, normalizeId } from "../../utils/idUtils";
import styles from "./ApplyJob.module.css";

const MAX_COVER_WORDS = 300;
const MAX_EXPERIENCE_WORDS = 200;

const countWords = (text) =>
  text.trim().split(/\s+/).filter((w) => w.length > 0).length;

function WordCount({ text, max }) {
  const n = countWords(text);
  return (
    <span className={cn(styles.count, n > max && styles.countOver)}>
      {n} of {max} words
    </span>
  );
}

const ApplyJob = () => {
  useDarkSurface();

  const { startupId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const normalizedStartupId = normalizeId(startupId);
  const role = user?.role;
  const userId = user?.id;

  const [startup, setStartup] = useState(null);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [formData, setFormData] = useState({
    position_id: searchParams.get("position") || "",
    cover_letter: "",
    experience: "",
    portfolio_url: "",
    resume: null,
  });

  const loadStartupDetails = useCallback(async () => {
    try {
      const response = await apiClient.get(`/api/startups/${normalizedStartupId}`);
      const startupData = response.data;
      setStartup(startupData);

      if (role === "entrepreneur" && userId === startupData?.owner?.id) {
        toast.error("You can't apply to your own startup.", {
          toastId: "own-startup-error",
        });
        navigate(getStartupDetailPath(normalizedStartupId));
        return;
      }

      try {
        const appsResponse = await userAPI.getUserApplications();
        const applications = appsResponse.data.results || appsResponse.data;
        if (
          Array.isArray(applications) &&
          applications.some((app) => app.startup?.id === startupData.id)
        ) {
          toast.error(`You've already applied to ${startupData.title}.`, {
            toastId: "already-applied-error",
          });
          navigate(getStartupDetailPath(normalizedStartupId));
        }
      } catch (error) {
        console.error("Failed to check existing applications:", error);
      }
    } catch (error) {
      console.error("Failed to load startup details:", error);
      toast.error("Couldn't load that startup.");
      navigate("/collaboration");
    } finally {
      setLoading(false);
    }
  }, [normalizedStartupId, role, userId, navigate]);

  const loadPositions = useCallback(async () => {
    try {
      const response = await apiClient.get(
        `/api/startups/${normalizedStartupId}/positions`
      );
      setPositions(response.data.positions || response.data || []);
    } catch (error) {
      console.error("Failed to load positions:", error);
      setPositions([]);
    }
  }, [normalizedStartupId]);

  /* Keyed on the role string rather than on isStudent/isEntrepreneur.
     AuthContext rebuilds those functions every render, so listing them as
     dependencies re-ran this effect — and refetched the startup, its
     positions and the user's applications — on every single render. */
  useEffect(() => {
    if (!role) return;
    if (role !== "student" && role !== "entrepreneur") {
      toast.error("Only students and entrepreneurs can apply.", {
        toastId: "role-error",
      });
      navigate("/dashboard");
      return;
    }
    loadStartupDetails();
    loadPositions();
  }, [role, navigate, loadStartupDetails, loadPositions]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) =>
    setFormData((prev) => ({ ...prev, resume: e.target.files[0] || null }));

  const selectedPosition =
    positions.find((p) => String(p.id) === String(formData.position_id)) || null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (countWords(formData.cover_letter) > MAX_COVER_WORDS) {
      toast.error(`Keep the cover letter under ${MAX_COVER_WORDS} words.`);
      return;
    }
    if (countWords(formData.experience) > MAX_EXPERIENCE_WORDS) {
      toast.error(`Keep your experience under ${MAX_EXPERIENCE_WORDS} words.`);
      return;
    }
    if (!formData.cover_letter.trim() || !formData.experience.trim()) {
      toast.error("Fill in the cover letter and your experience.");
      return;
    }
    if (!formData.position_id && positions.length > 0) {
      toast.error("Pick the position you're applying for.");
      return;
    }
    if (!formData.resume) {
      toast.error("Attach your resume as a PDF, DOC or DOCX.");
      return;
    }

    setSubmitting(true);
    try {
      setUploadingResume(true);
      const resumeData = new FormData();
      resumeData.append("file", formData.resume);
      const resumeResponse = await apiClient.post("/api/upload/resume", resumeData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const resumeUrl =
        resumeResponse.data?.file_url || resumeResponse.data?.file || "";
      if (!resumeUrl) throw new Error("Resume URL failed");
      setUploadingResume(false);

      await apiClient.post(`/api/collaborations/${normalizedStartupId}/apply`, {
        cover_letter: formData.cover_letter.trim(),
        experience: formData.experience.trim(),
        resume_url: resumeUrl,
        position_id: formData.position_id,
        portfolio_url: formData.portfolio_url.trim(),
      });

      toast.success("Application sent. You can track it from your dashboard.");
      navigate("/dashboard?tab=applications");
    } catch (error) {
      console.error("Submission failed:", error);
      toast.error(
        error.response?.data?.error || "Couldn't send the application. Please try again."
      );
    } finally {
      setSubmitting(false);
      setUploadingResume(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <Navbar />
        <main className={styles.body}>
          <Container>
            <div className={styles.center} role="status" aria-live="polite">
              <div className={styles.spinner} aria-hidden="true" />
              <p className={styles.centerText}>Loading</p>
            </div>
          </Container>
        </main>
        <Footer />
      </div>
    );
  }

  if (!startup) {
    return (
      <div className={styles.page}>
        <Navbar />
        <main className={styles.body}>
          <Container>
            <div className={styles.center}>
              <p className={styles.centerText}>
                We couldn&apos;t load that startup.
              </p>
              <Button to="/collaboration">Back to open roles</Button>
            </div>
          </Container>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Navbar />

      <main className={styles.body}>
        <Container>
          <div className={styles.shell}>
            <p className={styles.eyebrow}>Applying to</p>
            <h1 className={styles.title}>{startup.title}</h1>

            <div className={styles.tags}>
              {startup.category && (
                <Badge tone="neutral">{formatLabel(startup.category)}</Badge>
              )}
              {startup.field && <Badge tone="neutral">{startup.field}</Badge>}
              {startup.phase && <Badge tone="neutral">{startup.phase}</Badge>}
            </div>

            <div className={styles.brief}>
              <span className={styles.briefLabel}>
                {selectedPosition ? "About this role" : "About the startup"}
              </span>
              <p className={styles.briefText}>
                {(selectedPosition
                  ? selectedPosition.description
                  : startup.description) || startup.description}
              </p>

              {selectedPosition?.requirements && (
                <div className={styles.briefReq}>
                  <span className={styles.briefLabel}>Requirements</span>
                  <p className={styles.briefText}>{selectedPosition.requirements}</p>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              {positions.length > 0 && (
                <div>
                  <label className={styles.label} htmlFor="sl-position">
                    Position<span className={styles.req}>*</span>
                  </label>
                  <select
                    id="sl-position"
                    name="position_id"
                    className={styles.select}
                    value={formData.position_id}
                    onChange={handleInputChange}
                  >
                    <option value="">Choose a position</option>
                    {positions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <span className={styles.label}>
                  Resume<span className={styles.req}>*</span>
                </span>
                <div className={styles.file}>
                  <input
                    type="file"
                    id="sl-resume"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className={styles.fileInput}
                  />
                  <label htmlFor="sl-resume" className={styles.fileButton}>
                    Choose a file
                  </label>
                  {formData.resume ? (
                    <span className={styles.fileName}>{formData.resume.name}</span>
                  ) : (
                    <span className={styles.fileHint}>PDF, DOC or DOCX</span>
                  )}
                </div>
              </div>

              <div>
                <Input
                  label="Why you"
                  multiline
                  rows={6}
                  name="cover_letter"
                  value={formData.cover_letter}
                  onChange={handleInputChange}
                  placeholder="What you'd bring to this, and why this startup in particular."
                  required
                />
                <WordCount text={formData.cover_letter} max={MAX_COVER_WORDS} />
              </div>

              <div>
                <Input
                  label="Experience and skills"
                  multiline
                  rows={5}
                  name="experience"
                  value={formData.experience}
                  onChange={handleInputChange}
                  placeholder="What you've built or worked on that's relevant here."
                  required
                />
                <WordCount text={formData.experience} max={MAX_EXPERIENCE_WORDS} />
              </div>

              <Input
                label="Portfolio"
                optional
                type="url"
                name="portfolio_url"
                value={formData.portfolio_url}
                onChange={handleInputChange}
                placeholder="https://yourportfolio.com"
              />

              <div className={styles.actions}>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => navigate("/collaboration")}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button type="submit" size="lg" loading={submitting}>
                  {uploadingResume ? "Uploading resume" : "Send application"}
                </Button>
              </div>
            </form>
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
};

export default ApplyJob;
