import React, { useState, useEffect, useCallback, useRef } from "react";
import { Country, City } from "country-state-city";
import Select from "react-select";
import { toast } from "react-toastify";
import Cropper from "react-easy-crop";
import { Navbar } from "../../components/Navbar/Navbar";
import { Footer } from "../../components/Footer/Footer";
import { Badge, Button, Container, Input } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import cn from "../../utils/cn";
import formatLabel from "../../utils/formatLabel";
import { useAuth } from "../../contexts/AuthContext";
import { userAPI, uploadAPI } from "../../utils/apiServices";
import getCroppedImg from "../../utils/cropImage";
import { API_BASE_URL } from "../../utils/api";
import styles from "./AccountSettings.module.css";

// Resolves a relative media path to a full URL using the configured API base.
// In development: API_BASE_URL = 'http://127.0.0.1:8000' → full URL.
// In production:  API_BASE_URL = '' → path stays relative, served by Nginx.
const resolveMediaUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${API_BASE_URL}${path}`;
};

/* ── Icons ─────────────────────────────────────────────────────────────── */

const PlusIcon = (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

const CloseIcon = (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M18 6 6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const PencilIcon = (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const TrashIcon = (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const GithubIcon = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48l-.01-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.03a9.5 9.5 0 0 1 5 0c1.91-1.3 2.75-1.03 2.75-1.03.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85l-.01 2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2z" />
  </svg>
);

const LinkedinIcon = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.82-2.05 3.75-2.05 4 0 4.75 2.63 4.75 6.06V21h-4v-5.4c0-1.29-.02-2.95-1.8-2.95-1.8 0-2.07 1.4-2.07 2.86V21H9z" />
  </svg>
);

const GlobeIcon = (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    <path
      d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18z"
      stroke="currentColor"
      strokeWidth="2"
    />
  </svg>
);

/* ── Reusable entry collection ─────────────────────────────────────────── */

/**
 * Add-and-list block used for references, skills and experience. The original
 * repeated this markup three times, so a change to one drifted from the rest.
 */
function Collection({
  title,
  note,
  titlePlaceholder,
  descPlaceholder,
  draft,
  onDraftChange,
  onAdd,
  items,
  page,
  setPage,
  pageSize,
  onEdit,
  onDelete,
}) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const shown = items.slice((page - 1) * pageSize, page * pageSize);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {note && <p className={styles.sectionNote}>{note}</p>}
      </div>

      <div className={styles.addRow}>
        <Input
          label="Title"
          value={draft.title}
          onChange={(e) => onDraftChange("title", e.target.value)}
          placeholder={titlePlaceholder}
        />
        <Input
          label="Detail"
          value={draft.description}
          onChange={(e) => onDraftChange("description", e.target.value)}
          placeholder={descPlaceholder}
        />
        <Button variant="secondary" onClick={onAdd} iconLeft={PlusIcon}>
          Add
        </Button>
      </div>

      {items.length === 0 ? (
        <p className={styles.empty}>Nothing here yet. Add your first entry above.</p>
      ) : (
        <>
          <div className={styles.list}>
            {shown.map((item, index) => {
              const globalIndex = (page - 1) * pageSize + index;
              return (
                <div className={styles.entry} key={globalIndex}>
                  <div className={styles.entryBody}>
                    <p className={styles.entryTitle}>{item.title}</p>
                    <p className={styles.entryDesc}>{item.description}</p>
                  </div>
                  <div className={styles.entryActions}>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      onClick={() => onEdit(globalIndex)}
                      aria-label={`Edit ${item.title}`}
                    >
                      {PencilIcon}
                    </button>
                    <button
                      type="button"
                      className={cn(styles.iconBtn, styles.iconBtnDanger)}
                      onClick={() => onDelete(globalIndex)}
                      aria-label={`Delete ${item.title}`}
                    >
                      {TrashIcon}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className={styles.pager}>
              <button
                type="button"
                className={styles.pagerBtn}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label="Previous page"
              >
                ‹
              </button>
              <span className={styles.pagerReadout}>
                {page} of {totalPages}
              </span>
              <button
                type="button"
                className={styles.pagerBtn}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                aria-label="Next page"
              >
                ›
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

const App = () => {
  useDarkSurface();

  const { user, isStudent, isEntrepreneur, isInvestor, loading: authLoading } = useAuth();
  const [isProfilePublic, setIsProfilePublic] = useState(false);
  const [profileDescription, setProfileDescription] = useState(null);
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [references, setReferences] = useState([]);
  const [skills, setSkills] = useState([]);
  const [experiences, setExperiences] = useState([]);

  // Personal Info State
  const [savedFullName, setSavedFullName] = useState('');
  const [fullName, setFullName] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');

  const getWordCount = (text) => {
    if (!text || typeof text !== 'string') return 0;
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  };

  const [referencesPage, setReferencesPage] = useState(1);
  const [skillsPage, setSkillsPage] = useState(1);
  const [experiencesPage, setExperiencesPage] = useState(1);
  const [newReference, setNewReference] = useState({ title: '', description: '' });
  const [newSkill, setNewSkill] = useState({ title: '', description: '' });
  const [newExperience, setNewExperience] = useState({ title: '', description: '' });
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', description: '' });
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const PAGE_SIZE = 3;

  // Application management state
  const [profileStats, setProfileStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [bannerState, setBannerState] = useState({ type: null, message: '' });
  const [profilePicture, setProfilePicture] = useState(null);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const fileInputRef = useRef(null);

  // Crop Modal States
  const [isCropModalOpen, setIsCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [originalFileObject, setOriginalFileObject] = useState(null);
  const [dbOriginalPicture, setDbOriginalPicture] = useState(null);
  const [cropError, setCropError] = useState('');

  // Collapse/expand state for form sections

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      setLoading(true);

      // Load user profile data
      const profileResponse = await userAPI.getProfileData();

      const data = profileResponse.data;

      if (data.profile) {
        setIsProfilePublic(data.profile.is_public || false);
        setProfileDescription(data.profile.bio || data.profile.description || '');
        setProfilePicture(data.profile.profile_picture || null);
        setDbOriginalPicture(data.profile.original_profile_picture || null);
        if (data.profile.profile_picture_crop) {
          setCrop(data.profile.profile_picture_crop.crop || { x: 0, y: 0 });
          setZoom(data.profile.profile_picture_crop.zoom || 1);
        }
        setGithubUrl(data.profile.github_url || '');
        setLinkedinUrl(data.profile.linkedin_url || '');
        setPortfolioUrl(data.profile.website || '');
        setSkills(data.profile.skills || []);
        setExperiences(data.profile.experience || []);
        setReferences(data.profile.references || []);

        if (data.profile.user?.full_name) {
          setFullName(data.profile.user.full_name);
          setSavedFullName(data.profile.user.full_name);
        } else if (data.profile.full_name) {
          setFullName(data.profile.full_name);
          setSavedFullName(data.profile.full_name);
        }

        if (data.profile.location) {
          const parts = data.profile.location.split(',').map(s => s.trim());
          if (parts.length > 1) {
            setCity(parts[0]);
            setCountry(parts[1]);
          } else {
            setCountry(parts[0]);
          }
        }

        setReferencesPage(1);
        setSkillsPage(1);
        setExperiencesPage(1);
      }

      // Update stats
      if (data.stats) {
        setProfileStats(data.stats);
      }


    } catch (error) {
      console.error('Failed to load user data:', error);
      toast.error('Failed to load user data');
    } finally {
      setLoading(false);
    }
  };

  /* react-select is a third-party widget, so its colours have to be passed
     in as values. These mirror the design tokens rather than the slate
     palette (#0F172A / #3B82F6) the page used to carry. */
  const customSelectStyles = {
    control: (provided, state) => ({
      ...provided,
      backgroundColor: 'var(--sl-surface)',
      borderColor: state.isFocused ? 'var(--sl-electric-400)' : 'var(--sl-border)',
      borderRadius: '12px',
      minHeight: '46px',
      boxShadow: 'none',
      '&:hover': { borderColor: 'var(--sl-border-strong)' },
    }),
    valueContainer: (provided) => ({ ...provided, padding: '0 0.875rem' }),
    input: (provided) => ({ ...provided, color: 'var(--sl-text)' }),
    singleValue: (provided) => ({ ...provided, color: 'var(--sl-text)' }),
    placeholder: (provided) => ({ ...provided, color: 'var(--sl-text-muted)' }),
    indicatorSeparator: () => ({ display: 'none' }),
    dropdownIndicator: (provided) => ({ ...provided, color: 'var(--sl-text-muted)' }),
    clearIndicator: (provided) => ({ ...provided, color: 'var(--sl-text-muted)' }),
    menu: (provided) => ({
      ...provided,
      backgroundColor: 'var(--sl-surface-overlay)',
      border: '1px solid var(--sl-border)',
      borderRadius: '12px',
      overflow: 'hidden',
      zIndex: 40,
    }),
    menuList: (provided) => ({ ...provided, padding: '4px' }),
    option: (provided, state) => ({
      ...provided,
      backgroundColor: state.isSelected
        ? 'var(--sl-electric-500)'
        : state.isFocused
        ? 'var(--sl-glass-faint)'
        : 'transparent',
      color: state.isSelected ? 'var(--sl-text-on-electric)' : 'var(--sl-text-secondary)',
      borderRadius: '8px',
      cursor: 'pointer',
    }),
  };


  // Toggle visibility and persist directly to DB
  const handleToggle = async () => {
    const newValue = !isProfilePublic;
    setIsProfilePublic(newValue);
    try {
      await userAPI.updateProfileData({ is_public: newValue });
      toast.success(`Profile visibility set to ${newValue ? 'Public' : 'Private'}`);
    } catch (err) {
      console.error("Failed to update visibility:", err);
      // Revert local state if API fails
      setIsProfilePublic(!newValue);
      toast.error("Failed to update visibility. Please try again.");
    }
  };

  // Application management functions
  const formatUrl = (url) => {
    if (!url || typeof url !== 'string' || url.trim() === '') return '';
    const trimmed = url.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return `https://${trimmed}`;
    }
    return trimmed;
  };

  const handleProfilePictureClick = () => {
    if (!isUploadingPicture) {
      if (dbOriginalPicture) {
        // If an original picture exists, open the crop modal with it
        setCropImageSrc(resolveMediaUrl(dbOriginalPicture));
        setCropError('');
        setIsCropModalOpen(true);
      } else {
        // Otherwise, open file selector directly
        fileInputRef.current?.click();
      }
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      return;
    }

    // Read full file to string for Cropper
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      setCropImageSrc(reader.result);
      setOriginalFileObject(file);
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCropError('');
      setIsCropModalOpen(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
    });
    reader.readAsDataURL(file);
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCropSave = async () => {
    setIsUploadingPicture(true);
    setCropError('');
    try {
      if (!croppedAreaPixels) throw new Error("Please wait for the image to load fully.");
      // 1. Physically crop the image using canvas
      const croppedBlob = await getCroppedImg(cropImageSrc, croppedAreaPixels);
      if (!croppedBlob) throw new Error("Failed to process image block. Try another image.");

      // Some mobile webviews crash on `new File()`, wrap it safely:
      let croppedFile;
      try {
        croppedFile = new File([croppedBlob], 'profile_cropped.jpg', { type: 'image/jpeg' });
      } catch {
        // Fallback for older browsers: use the blob directly, uploadAPI handles formData
        croppedFile = croppedBlob;
        croppedFile.name = 'profile_cropped.jpg';
      }

      const cropData = { crop, zoom };

      const response = await uploadAPI.uploadProfilePicture(croppedFile, originalFileObject, cropData);

      if (response.data && response.data.file_url) {
        setProfilePicture(response.data.file_url);
        toast.success('Profile picture updated successfully');
        loadUserData();
        setIsCropModalOpen(false);
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (error) {
      console.error('Failed to crop and upload:', error);
      let userMsg = 'An unexpected error occurred. Please try again later.';
      const rawMsg = error.message ? error.message.toLowerCase() : '';

      if (rawMsg.includes('timeout') || error.code === 'ECONNABORTED') {
        userMsg = 'Upload took too long due to a slow connection. Please try again.';
      } else if (rawMsg.includes('network error') || !window.navigator.onLine) {
        userMsg = 'Unable to connect to the server. Please check your internet connection.';
      } else if (error.response && error.response.status >= 500) {
        userMsg = 'Our servers are currently experiencing issues. Please try again later.';
      } else if (error.response && error.response.status === 413) {
        userMsg = 'The image file is too large. Please select a smaller photo.';
      } else if (error.message && !error.response) {
        // Safe standard Javascript errors if thrown locally
        userMsg = error.message;
      }

      setCropError(userMsg);
    } finally {
      setIsUploadingPicture(false);
    }
  };

  const handleRemovePicture = async () => {
    // Save a blank profile update to remove picture
    // But since uploadAPI doesn't have a specific `deleteProfilePicture` endpoint,
    // we can use `userAPI.updateProfileData({ profile_picture: null })`
    // However, Django's REST framework handles wiping fields using PATCH nicely
    try {
      setIsUploadingPicture(true);
      await userAPI.updateProfileData({ profile_picture: null, original_profile_picture: null, profile_picture_crop: {} });
      setProfilePicture(null);
      setDbOriginalPicture(null);
      setIsCropModalOpen(false);
      toast.success('Profile picture removed');
    } catch (error) {
      console.error('Failed to remove picture:', error);
      toast.error('Failed to remove picture');
    } finally {
      setIsUploadingPicture(false);
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setBannerState({ type: null, message: '' });

    try {
      const profileData = {
        bio: profileDescription || '',
        github_url: formatUrl(githubUrl),
        linkedin_url: formatUrl(linkedinUrl),
        website: formatUrl(portfolioUrl),
        skills: skills,
        experience: experiences,
        references: references,
        full_name: fullName,
        location: [city, country].filter(Boolean).join(', ')
      };

      await userAPI.updateProfileData(profileData);
      setSavedFullName(fullName);
      setBannerState({ type: 'success', message: 'Profile saved successfully' });
      setTimeout(() => setBannerState({ type: null, message: '' }), 5000);
    } catch (error) {
      console.error('Failed to update profile:', error);
      let errMsg = 'Failed to save profile. Please check your data and try again.';
      if (error.response && error.response.data) {
        const data = error.response.data;
        if (typeof data === 'object') {
          const firstKey = Object.keys(data)[0];
          if (firstKey && Array.isArray(data[firstKey])) {
            errMsg = `${firstKey}: ${data[firstKey][0]}`;
          } else if (data.detail) {
            errMsg = data.detail;
          }
        }
      }
      setBannerState({ type: 'error', message: errMsg });
      setTimeout(() => setBannerState({ type: null, message: '' }), 6000);
    } finally {
      setIsSaving(false);
    }
  };

  // Generic handler to add a new item to a specific list.
  const handleNewItemChange = (type, field, value) => {
    const updater = type === 'references'
      ? setNewReference
      : type === 'skills'
        ? setNewSkill
        : setNewExperience;
    updater(prev => ({ ...prev, [field]: value }));
  };

  const handleAddItem = (type) => {
    const { title, description } =
      type === 'references'
        ? newReference
        : type === 'skills'
          ? newSkill
          : newExperience;

    if (!title.trim() || !description.trim()) {
      toast.error('Please fill in both name and description before adding.');
      return;
    }

    const wordCount = getWordCount(description);
    if (wordCount > 35) {
      toast.error(`Description exceeds the word limit of 35 words (Current: ${wordCount})`);
      return;
    }

    const newItem = { title: title.trim(), description: description.trim() };

    if (type === 'references') {
      const updated = [...references, newItem];
      setReferences(updated);
      setReferencesPage(Math.ceil(updated.length / PAGE_SIZE));
      setNewReference({ title: '', description: '' });
    } else if (type === 'skills') {
      const updated = [...skills, newItem];
      setSkills(updated);
      setSkillsPage(Math.ceil(updated.length / PAGE_SIZE));
      setNewSkill({ title: '', description: '' });
    } else {
      const updated = [...experiences, newItem];
      setExperiences(updated);
      setExperiencesPage(Math.ceil(updated.length / PAGE_SIZE));
      setNewExperience({ title: '', description: '' });
    }
    toast.success('Entry added — press Finalize Profile to save.');
  };


  const openDeleteConfirm = (type, index) => setDeleteConfirm({ type, index });

  const handleConfirmDelete = () => {
    if (!deleteConfirm) return;
    const { type, index } = deleteConfirm;
    setDeleteConfirm(null);
    handleRemoveItem(type, index);
  };

  const handleRemoveItem = (type, index) => {
    if (type === 'references') {
      const updated = references.filter((_, i) => i !== index);
      setReferences(updated);
      setReferencesPage(prev => Math.min(prev, Math.max(1, Math.ceil(updated.length / 3))));
    } else if (type === 'skills') {
      const updated = skills.filter((_, i) => i !== index);
      setSkills(updated);
      setSkillsPage(prev => Math.min(prev, Math.max(1, Math.ceil(updated.length / 3))));
    } else {
      const updated = experiences.filter((_, i) => i !== index);
      setExperiences(updated);
      setExperiencesPage(prev => Math.min(prev, Math.max(1, Math.ceil(updated.length / 3))));
    }
    toast.success('Entry removed — press Finalize Profile to save.');
  };

  const handleEditItem = (type, index) => {
    if (type === 'profile_description') {
      setEditingItem({ type, index: 0 });
      setEditForm({
        title: 'Profile Description',
        description: profileDescription || ''
      });
      return;
    }
    const realGetter = type === 'references' ? references : type === 'skills' ? skills : experiences;
    const currentItem = realGetter[index];
    if (!currentItem) {
      return;
    }

    setEditingItem({ type, index });
    setEditForm({
      title: currentItem.title || '',
      description: currentItem.description || ''
    });
  };

  const handleEditFieldChange = (field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const closeEditModal = () => {
    setEditingItem(null);
    setEditForm({ title: '', description: '' });
  };

  const handleSaveEdit = (event) => {
    event.preventDefault();
    if (!editingItem) return;

    const title = editForm.title.trim();
    const description = editForm.description.trim();

    if ((editingItem.type !== 'profile_description' && !title) || !description) {
      toast.error('Both fields are required.');
      return;
    }

    const wordCount = getWordCount(description);
    if (editingItem.type === 'profile_description') {
      if (wordCount > 50) {
        toast.error(`Bio exceeds the word limit of 50 words (Current: ${wordCount})`);
        return;
      }
    } else {
      if (wordCount > 35) {
        toast.error(`Description exceeds the word limit of 35 words (Current: ${wordCount})`);
        return;
      }
    }

    if (editingItem.type === 'profile_description') {
      setProfileDescription(description);
      toast.success('Bio updated — press Finalize Profile to save.');
      closeEditModal();
      return;
    }

    if (editingItem.type === 'references') {
      setReferences(prev => prev.map((item, i) =>
        i === editingItem.index ? { ...item, title, description } : item
      ));
    } else if (editingItem.type === 'skills') {
      setSkills(prev => prev.map((item, i) =>
        i === editingItem.index ? { ...item, title, description } : item
      ));
    } else {
      setExperiences(prev => prev.map((item, i) =>
        i === editingItem.index ? { ...item, title, description } : item
      ));
    }
    toast.success('Entry updated — press Finalize Profile to save.');
    closeEditModal();
  };




  const socials = [
    ["GitHub", githubUrl, GithubIcon],
    ["LinkedIn", linkedinUrl, LinkedinIcon],
    ["Portfolio", portfolioUrl, GlobeIcon],
  ];

  const statRows = [
    ["Profile views", profileStats.profile_views],
    ...(isStudent()
      ? [["Applications sent", profileStats.applications_submitted]]
      : []),
    ...(isEntrepreneur() ? [["Startups", profileStats.startups_created]] : []),
    ...(isInvestor() ? [["Saved", profileStats.favorites_count]] : []),
  ];

  if (authLoading || loading) {
    return (
      <div className={styles.page}>
        <Navbar />
        <main className={styles.body}>
          <Container>
            <div className={styles.centre} role="status" aria-live="polite">
              <div className={styles.spinner} aria-hidden="true" />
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
          <div className={styles.fadeIn}>
            <div className={styles.head}>
              <div>
                <h1 className={styles.title}>Your profile</h1>
                <p className={styles.lede}>
                  This is what founders and collaborators see when they look you up.
                </p>
              </div>

              <div className={styles.visibility}>
                <span className={styles.visibilityText}>
                  <span className={styles.visibilityTitle}>
                    {isProfilePublic ? "Public profile" : "Private profile"}
                  </span>
                  <span className={styles.visibilityNote}>
                    {isProfilePublic
                      ? "Anyone on StartLnk can find you"
                      : "Hidden from search and Network"}
                  </span>
                </span>
                <label className={styles.switch}>
                  <input
                    type="checkbox"
                    checked={isProfilePublic}
                    onChange={handleToggle}
                    aria-label="Make my profile public"
                  />
                  <span className={styles.slider} />
                </label>
              </div>
            </div>

            <div className={styles.layout}>
              {/* ── Rail ──────────────────────────────────────────────── */}
              <aside className={styles.rail}>
                <div className={cn(styles.card, styles.identity)}>
                  <button
                    type="button"
                    className={styles.pictureButton}
                    onClick={handleProfilePictureClick}
                    aria-label="Change profile picture"
                  >
                    <span className={styles.picture}>
                      {isUploadingPicture ? (
                        <span className={styles.spinner} aria-hidden="true" />
                      ) : profilePicture ? (
                        <img src={resolveMediaUrl(profilePicture)} alt="" />
                      ) : (
                        (savedFullName || user?.username || "U").charAt(0).toUpperCase()
                      )}
                    </span>
                    <span className={styles.pictureBadge}>{PlusIcon}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    hidden
                  />

                  <h2 className={styles.name}>
                    {savedFullName || user?.username || "Unknown user"}
                  </h2>
                  <p className={styles.handle}>
                    <span>@{user?.username}</span>
                    {user?.role && <Badge tone="neutral">{formatLabel(user.role)}</Badge>}
                  </p>

                  <div className={styles.bio}>
                    <span className={cn(!profileDescription && styles.bioEmpty)}>
                      {profileDescription ||
                        "No bio yet. A couple of lines about what you build goes a long way."}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={styles.bioEdit}
                    onClick={() => handleEditItem("profile_description", 0)}
                  >
                    {profileDescription ? "Edit bio" : "Add a bio"}
                  </button>

                  {statRows.length > 0 && (
                    <div className={styles.stats}>
                      {statRows.map(([label, value]) => (
                        <div key={label} className={styles.stat}>
                          <span className={styles.statLabel}>{label}</span>
                          <span className={styles.statValue}>{value || 0}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className={styles.socials}>
                    {socials.map(([label, url, icon]) =>
                      url ? (
                        <a
                          key={label}
                          href={url.startsWith("http") ? url : `https://${url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={cn(styles.social, styles.socialOn)}
                          title={label}
                        >
                          {icon}
                        </a>
                      ) : (
                        <span
                          key={label}
                          className={cn(styles.social, styles.socialOff)}
                          title={`Add your ${label} link below`}
                        >
                          {icon}
                        </span>
                      )
                    )}
                  </div>
                </div>

                <div className={styles.tip}>
                  <p className={styles.tipTitle}>Worth doing</p>
                  <p className={styles.tipText}>
                    Profiles with a bio, a skill and one link get noticed far more
                    often than empty ones. It takes about two minutes.
                  </p>
                </div>
              </aside>

              {/* ── Main ──────────────────────────────────────────────── */}
              <div className={styles.main}>
                <section className={styles.section}>
                  <div className={styles.sectionHead}>
                    <h2 className={styles.sectionTitle}>About you</h2>
                  </div>

                  <div className={styles.fields}>
                    <Input
                      label="Full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                    />

                    <div className={styles.row}>
                      <div>
                        <span className={styles.label}>Country</span>
                        <Select
                          options={Country.getAllCountries().map((c) => ({
                            value: c.name,
                            label: c.name,
                            isoCode: c.isoCode,
                          }))}
                          value={country ? { value: country, label: country } : null}
                          onChange={(option) => {
                            setCountry(option ? option.value : "");
                            setCity("");
                          }}
                          styles={customSelectStyles}
                          menuPlacement="auto"
                          placeholder="Select country"
                          isSearchable
                          isClearable
                        />
                      </div>
                      <div>
                        <span className={styles.label}>City</span>
                        <Select
                          options={
                            country &&
                            Country.getAllCountries().find((c) => c.name === country)
                              ? (
                                  City.getCitiesOfCountry(
                                    Country.getAllCountries().find(
                                      (c) => c.name === country
                                    ).isoCode
                                  ) || []
                                ).map((c) => ({ value: c.name, label: c.name }))
                              : []
                          }
                          value={city ? { value: city, label: city } : null}
                          onChange={(option) => setCity(option ? option.value : "")}
                          styles={customSelectStyles}
                          menuPlacement="auto"
                          placeholder={country ? "Select city" : "Pick a country first"}
                          isSearchable
                          isClearable
                          isDisabled={!country}
                        />
                      </div>
                    </div>
                  </div>
                </section>

                <section className={styles.section}>
                  <div className={styles.sectionHead}>
                    <h2 className={styles.sectionTitle}>Links</h2>
                    <p className={styles.sectionNote}>
                      Optional, but they help people verify who you are.
                    </p>
                  </div>

                  <div className={styles.row}>
                    <Input
                      label="GitHub"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="github.com/you"
                    />
                    <Input
                      label="LinkedIn"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      placeholder="linkedin.com/in/you"
                    />
                    <Input
                      label="Portfolio"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      placeholder="yoursite.com"
                    />
                  </div>
                </section>

                <Collection
                  title="References"
                  note="People who can vouch for your work."
                  titlePlaceholder="Prof. Mark Ellis, MIT"
                  descPlaceholder="Supervised my final year project"
                  draft={newReference}
                  onDraftChange={(field, value) =>
                    handleNewItemChange("references", field, value)
                  }
                  onAdd={() => handleAddItem("references")}
                  items={references}
                  page={referencesPage}
                  setPage={setReferencesPage}
                  pageSize={PAGE_SIZE}
                  onEdit={(i) => handleEditItem("references", i)}
                  onDelete={(i) => openDeleteConfirm("references", i)}
                />

                <Collection
                  title="Skills"
                  note="What you're good at, and roughly how good."
                  titlePlaceholder="Django"
                  descPlaceholder="Five years, three production apps"
                  draft={newSkill}
                  onDraftChange={(field, value) =>
                    handleNewItemChange("skills", field, value)
                  }
                  onAdd={() => handleAddItem("skills")}
                  items={skills}
                  page={skillsPage}
                  setPage={setSkillsPage}
                  pageSize={PAGE_SIZE}
                  onEdit={(i) => handleEditItem("skills", i)}
                  onDelete={(i) => openDeleteConfirm("skills", i)}
                />

                <Collection
                  title="Experience"
                  note="Where you've worked or what you've built."
                  titlePlaceholder="Backend engineer, Zaytoon Pay"
                  descPlaceholder="Built the reconciliation pipeline"
                  draft={newExperience}
                  onDraftChange={(field, value) =>
                    handleNewItemChange("experiences", field, value)
                  }
                  onAdd={() => handleAddItem("experiences")}
                  items={experiences}
                  page={experiencesPage}
                  setPage={setExperiencesPage}
                  pageSize={PAGE_SIZE}
                  onEdit={(i) => handleEditItem("experiences", i)}
                  onDelete={(i) => openDeleteConfirm("experiences", i)}
                />

                <div className={styles.saveBar}>
                  <p className={styles.saveNote}>
                    Changes are kept here until you save them.
                  </p>
                  <Button size="lg" onClick={handleSave} loading={isSaving}>
                    Save profile
                  </Button>
                </div>

                {bannerState.type === "success" && (
                  <p className={cn(styles.banner, styles.bannerOk)}>
                    {bannerState.message}
                  </p>
                )}
                {bannerState.type === "error" && (
                  <p className={cn(styles.banner, styles.bannerBad)}>
                    {bannerState.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </Container>
      </main>

      <Footer />

      {/* ── Edit entry / bio ──────────────────────────────────────────── */}
      {editingItem && (
        <div className={styles.overlay} onClick={closeEditModal}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sl-edit-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHead}>
              <h2 className={styles.modalTitle} id="sl-edit-title">
                {editingItem.type === "profile_description" ? "Your bio" : "Edit entry"}
              </h2>
              <button
                type="button"
                className={styles.modalClose}
                onClick={closeEditModal}
               
                aria-label="Close"
              >
                {CloseIcon}
              </button>
            </div>

            <div className={styles.modalBody}>
              {editingItem.type !== "profile_description" && (
                <Input
                  label="Title"
                  value={editForm.title}
                  onChange={(e) => handleEditFieldChange("title", e.target.value)}
                  autoFocus
                />
              )}
              <Input
                label={editingItem.type === "profile_description" ? "Bio" : "Detail"}
                multiline
                rows={4}
                value={editForm.description}
                onChange={(e) => handleEditFieldChange("description", e.target.value)}
                autoFocus={editingItem.type === "profile_description"}
              />
            </div>

            <div className={styles.modalFoot}>
              <Button variant="secondary" onClick={closeEditModal}>
                Cancel
              </Button>
              <Button onClick={handleSaveEdit}>
                Save
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete confirmation ───────────────────────────────────────── */}
      {deleteConfirm && (
        <div className={styles.overlay} onClick={() => setDeleteConfirm(null)}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sl-del-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHead}>
              <h2 className={styles.modalTitle} id="sl-del-title">
                Delete this entry?
              </h2>
            </div>
            <div className={styles.modalBody}>
              <p className={styles.modalText}>
                It disappears from your profile once you save.
              </p>
            </div>
            <div className={styles.modalFoot}>
              <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>
                Keep it
              </Button>
              <Button variant="danger" onClick={handleConfirmDelete}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Crop ──────────────────────────────────────────────────────── */}
      {isCropModalOpen && (
        <div
          className={styles.overlay}
          onClick={() => !isUploadingPicture && setIsCropModalOpen(false)}
        >
          <div
            className={cn(styles.modal, styles.modalWide)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sl-crop-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHead}>
              <h2 className={styles.modalTitle} id="sl-crop-title">
                Position your photo
              </h2>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setIsCropModalOpen(false)}
                disabled={isUploadingPicture}
                aria-label="Close"
              >
                {CloseIcon}
              </button>
            </div>

            <div className={styles.modalBody}>
              {cropError && <p className={styles.modalWarn}>{cropError}</p>}

              <div className={styles.cropArea}>
                <Cropper
                  image={cropImageSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  cropShape="round"
                  showGrid={false}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                />
              </div>

              <div className={styles.cropControls}>
                <span className={styles.saveNote}>Zoom</span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Zoom"
                />
              </div>
            </div>

            <div className={styles.modalFoot}>
              {(profilePicture || dbOriginalPicture) && (
                <Button
                  variant="ghost"
                  onClick={handleRemovePicture}
                  disabled={isUploadingPicture}
                >
                  Remove photo
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={() => setIsCropModalOpen(false)}
                disabled={isUploadingPicture}
              >
                Cancel
              </Button>
              <Button onClick={handleCropSave} loading={isUploadingPicture}>
                Save photo
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
