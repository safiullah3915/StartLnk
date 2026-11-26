import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../contexts/AuthContext";
import apiClient from "../../utils/axiosConfig";
import PageLayout from "../../components/layout/PageLayout";
import { Button, Container, Input } from "../../components/ui";
import cn from "../../utils/cn";
import styles from "./PitchIdea.module.css";

function Section({ title, lede, children }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {lede && <p className={styles.sectionLede}>{lede}</p>}
      <div className={styles.fields}>{children}</div>
    </section>
  );
}

const PitchIdea = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [investors, setInvestors] = useState([]);
  const [selectedInvestors, setSelectedInvestors] = useState([]);
  const [pitchData, setPitchData] = useState({
    title: "",
    executive_summary: "",
    problem_statement: "",
    solution: "",
    market_size: "",
    business_model: "",
    funding_needed: "",
    use_of_funds: "",
    pitch_deck_url: "",
    video_pitch_url: "",
    contact_email: user?.email || "",
    contact_phone: "",
  });

  const role = user?.role;

  const loadInvestors = useCallback(async () => {
    try {
      // Proxy for an investor directory: whoever is online right now.
      const response = await apiClient.get("/api/messages/users/online");
      const list = Array.isArray(response.data) ? response.data : [];
      setInvestors(list.filter((u) => u.role === "investor"));
    } catch (error) {
      console.error("Failed to load investors:", error);
      // Non-critical: the pitch can still go to the marketplace.
    }
  }, []);

  /* Depends on the role string, not on isEntrepreneur. AuthContext rebuilds
     that function on every render, so listing it here re-ran this effect —
     and refetched the investor list — on every render. */
  useEffect(() => {
    if (!role) return;
    if (role !== "entrepreneur") {
      toast.error("Only entrepreneurs can pitch a business idea.");
      navigate("/dashboard");
      return;
    }
    loadInvestors();
  }, [role, navigate, loadInvestors]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setPitchData((prev) => ({ ...prev, [name]: value }));
  };

  const handleInvestorToggle = (investorId) => {
    setSelectedInvestors((prev) =>
      prev.includes(investorId)
        ? prev.filter((id) => id !== investorId)
        : [...prev, investorId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !pitchData.title.trim() ||
      !pitchData.executive_summary.trim() ||
      !pitchData.problem_statement.trim()
    ) {
      toast.error("Fill in the title, summary and problem first.");
      return;
    }

    /* Only require a pick when there is someone to pick. The old guard
       rejected an empty selection unconditionally, so with no investors
       online the form said the pitch would go to the marketplace, left the
       button enabled, and then failed on every press. */
    if (investors.length > 0 && selectedInvestors.length === 0) {
      toast.error("Choose at least one investor to pitch to.");
      return;
    }

    setLoading(true);

    try {
      // Field mapping unchanged: the pitch fields ride along in startup
      // columns the collaboration flow doesn't use.
      const startupPayload = {
        title: pitchData.title,
        description: pitchData.executive_summary,
        field: pitchData.market_size,
        type: "marketplace",
        category: "other",
        asking_price: pitchData.funding_needed,
        website_url: pitchData.pitch_deck_url || null,
        ttm_revenue: pitchData.problem_statement,
        ttm_profit: pitchData.solution,
        last_month_revenue: pitchData.business_model,
        last_month_profit: pitchData.use_of_funds,
      };

      const startupResponse = await apiClient.post("/api/startups", startupPayload);
      const startupId = startupResponse.data.id;

      const notificationPromises = selectedInvestors.map((investorId) =>
        apiClient
          .post("/api/notifications", {
            user_id: investorId,
            type: "pitch",
            title: `New Business Pitch: ${pitchData.title}`,
            message: `${user.username} has pitched their business idea "${pitchData.title}" to you. Check it out in the marketplace!`,
            data: {
              startup_id: startupId,
              entrepreneur_id: user.id,
              contact_email: pitchData.contact_email,
              contact_phone: pitchData.contact_phone,
              pitch_deck_url: pitchData.pitch_deck_url,
              video_pitch_url: pitchData.video_pitch_url,
            },
          })
          .catch((err) => {
            console.warn("Failed to notify investor:", investorId, err);
            return null;
          })
      );

      await Promise.allSettled(notificationPromises);

      toast.success(
        selectedInvestors.length > 0
          ? "Pitch sent."
          : "Pitch published to the marketplace."
      );
      navigate("/dashboard");
    } catch (error) {
      console.error("Failed to submit pitch:", error);
      toast.error("Couldn't submit the pitch. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (role && role !== "entrepreneur") return null;

  return (
    <PageLayout
      title="Pitch your idea"
      lede="Put your concept in front of investors. Everything here lands in one pitch — the shorter and more concrete, the better it reads."
    >
      <Container>
        <form onSubmit={handleSubmit} className={styles.form}>
        <Section title="The idea">
          <Input
            label="Title"
            type="text"
            name="title"
            value={pitchData.title}
            onChange={handleInputChange}
            placeholder="Same-day payouts for freelancers"
            required
          />
          <Input
            label="Executive summary"
            multiline
            rows={4}
            name="executive_summary"
            value={pitchData.executive_summary}
            onChange={handleInputChange}
            placeholder="Your elevator pitch, in a few sentences."
            required
          />
        </Section>

        <Section
          title="Problem and solution"
          lede="What's broken today, and what you're doing about it."
        >
          <div className={styles.row}>
            <Input
              label="Problem"
              multiline
              rows={4}
              name="problem_statement"
              value={pitchData.problem_statement}
              onChange={handleInputChange}
              placeholder="Who is stuck, and with what?"
              required
            />
            <Input
              label="Solution"
              multiline
              rows={4}
              name="solution"
              value={pitchData.solution}
              onChange={handleInputChange}
              placeholder="How your product fixes it."
              required
            />
          </div>

          <div className={styles.row}>
            <Input
              label="Market and target"
              optional
              type="text"
              name="market_size"
              value={pitchData.market_size}
              onChange={handleInputChange}
              placeholder="Freelancers in Pakistan"
            />
            <Input
              label="Business model"
              optional
              type="text"
              name="business_model"
              value={pitchData.business_model}
              onChange={handleInputChange}
              placeholder="1.5% per transfer"
            />
          </div>
        </Section>

        <Section title="Funding">
          <div className={styles.row}>
            <Input
              label="Funding needed"
              optional
              type="text"
              name="funding_needed"
              value={pitchData.funding_needed}
              onChange={handleInputChange}
              placeholder="$150,000"
            />
            <Input
              label="Use of funds"
              optional
              type="text"
              name="use_of_funds"
              value={pitchData.use_of_funds}
              onChange={handleInputChange}
              placeholder="Two engineers and a compliance lead"
            />
          </div>
        </Section>

        <Section title="Supporting material">
          <div className={styles.row}>
            <Input
              label="Pitch deck"
              optional
              type="url"
              name="pitch_deck_url"
              value={pitchData.pitch_deck_url}
              onChange={handleInputChange}
              placeholder="https://..."
            />
            <Input
              label="Video pitch"
              optional
              type="url"
              name="video_pitch_url"
              value={pitchData.video_pitch_url}
              onChange={handleInputChange}
              placeholder="https://..."
            />
          </div>

          <div className={styles.row}>
            <Input
              label="Contact email"
              type="email"
              name="contact_email"
              value={pitchData.contact_email}
              onChange={handleInputChange}
              placeholder="you@example.com"
              required
            />
            <Input
              label="Contact phone"
              optional
              type="tel"
              name="contact_phone"
              value={pitchData.contact_phone}
              onChange={handleInputChange}
              placeholder="+92 300 1234567"
            />
          </div>
        </Section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Who sees it</h2>
          <p className={styles.sectionLede}>
            {investors.length > 0
              ? "Investors online right now. Pick anyone whose focus matches."
              : "No investors are online at the moment."}
          </p>

          {investors.length === 0 ? (
            <p className={styles.notice}>
              Your pitch will be published to the marketplace, where investors
              can find it on their own.
            </p>
          ) : (
            <div className={styles.investors}>
              {investors.map((investor) => {
                const selected = selectedInvestors.includes(investor.id);
                return (
                  <label
                    key={investor.id}
                    className={cn(
                      styles.investor,
                      selected && styles.investorSelected
                    )}
                  >
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={selected}
                      onChange={() => handleInvestorToggle(investor.id)}
                    />
                    <span className={styles.investorInfo}>
                      <span className={styles.investorName}>
                        {investor.username}
                      </span>
                      <span className={styles.investorEmail}>
                        {investor.email}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </section>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="ghost"
            onClick={() => navigate("/dashboard")}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" loading={loading}>
            {investors.length > 0 ? "Send pitch" : "Publish pitch"}
          </Button>
        </div>
        </form>
      </Container>
    </PageLayout>
  );
};

export default PitchIdea;
