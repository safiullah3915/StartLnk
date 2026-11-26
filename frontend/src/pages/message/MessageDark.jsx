import React, { useState, useEffect, useRef } from "react";
import { Navbar } from "../../components/Navbar/Navbar";
import { useAuth } from "../../contexts/AuthContext";
import MessageService from "../../services/MessageService";
import { userAPI, positionAPI } from "../../utils/apiServices";
import { toast } from "react-toastify";
import { Button } from "../../components/ui";
import useDarkSurface from "../../hooks/useDarkSurface";
import cn from "../../utils/cn";
import styles from "./Message.module.css";

// Messaging poll cadence. Was 2s, which meant two requests per second per
// open tab against endpoints that returned whole conversation histories.
const POLL_INTERVAL_MS = 5000;

/* ── Icons ─────────────────────────────────────────────────────────────── */

const SearchIcon = (props) => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const CloseIcon = (props) => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const MenuIcon = (props) => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const ChevronIcon = (props) => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
  </svg>
);

const TickIcon = (props) => (
  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
  </svg>
);

const SendIcon = (props) => (
  <svg fill="currentColor" viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.917H12.75a.75.75 0 010 1.5H4.984l-2.432 7.918a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
  </svg>
);

const TeamIcon = (props) => (
  <svg fill="currentColor" viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
  </svg>
);

const DotsIcon = (props) => (
  <svg fill="currentColor" viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
  </svg>
);

/* ── Member row in the team modal ──────────────────────────────────────── */

const TeamMemberRow = React.memo(function TeamMemberRow({
  member,
  isSelected,
  assignment,
  positionOptions,
  onToggleMember,
  onSelectRole,
  onCustomRoleChange,
}) {
  return (
    <div>
      <button
        type="button"
        className={cn(styles.member, isSelected && styles.memberSelected)}
        onClick={() => onToggleMember(member)}
        aria-pressed={isSelected}
      >
        <span className={styles.memberAvatar}>
          {member.username.charAt(0).toUpperCase()}
        </span>
        <span className={styles.memberInfo}>
          <span className={styles.memberName}>{member.username}</span>
          <span className={styles.memberEmail}>{member.email}</span>
        </span>
        <span className={cn(styles.memberTick, isSelected && styles.memberTickOn)}>
          {isSelected ? <TickIcon /> : null}
        </span>
      </button>

      {isSelected && (
        <div className={styles.roleRow}>
          <span className={styles.roleLabel}>Position</span>
          {/* A native select: keyboard and mobile behaviour for free, where
              this was a hand-rolled dropdown with its own open/close state. */}
          {/* Positions come from the selected startup, so until one is
              chosen the only real choice is a custom title. Say so instead of
              offering an empty list. */}
          <select
            className={styles.roleSelect}
            value={assignment.role}
            onChange={(e) => onSelectRole(member.id, e.target.value)}
          >
            <option value="">
              {positionOptions.length
                ? "Select a position"
                : "No positions posted"}
            </option>
            {positionOptions.map((title) => (
              <option key={title} value={title}>
                {title}
              </option>
            ))}
            <option value="__other__">Other</option>
          </select>
          {assignment.role === "__other__" && (
            <input
              type="text"
              className={styles.roleSelect}
              placeholder="Custom title"
              value={assignment.customRole}
              onChange={(e) => onCustomRoleChange(member.id, e.target.value)}
            />
          )}
        </div>
      )}
    </div>
  );
});

const MessageDark = () => {
  useDarkSurface();

  const { user, isEntrepreneur } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [presenceByUser, setPresenceByUser] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('chats'); // 'chats', 'people', 'teams'

  const getDateLabel = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (messageDate.getTime() === today.getTime()) {
      return 'Today';
    } else if (messageDate.getTime() === yesterday.getTime()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString(undefined, {
        month: 'long',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    }
  };
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [userStartups, setUserStartups] = useState([]);
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isEditTeamLoading, setIsEditTeamLoading] = useState(false);
  const [editingConversation, setEditingConversation] = useState(null);
  const [isRemoveTeamConfirmOpen, setIsRemoveTeamConfirmOpen] = useState(false);
  const [isStartupDropdownOpen, setIsStartupDropdownOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [customNotification, setCustomNotification] = useState(null);
  const chatAreaRef = useRef(null);

  useEffect(() => {
    if (customNotification) {
      const timer = setTimeout(() => {
        setCustomNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [customNotification]);

  // Team Modal States
  const [selectedStartup, setSelectedStartup] = useState(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [startupPositions, setStartupPositions] = useState([]);
  const [memberAssignments, setMemberAssignments] = useState({});
  const [allUsersForSearch, setAllUsersForSearch] = useState([]);

  // Memoized filtered members to prevent lag during search
  const filteredMembers = React.useMemo(() => {
    const search = memberSearch.toLowerCase();
    return allUsersForSearch.filter(u =>
      u.username.toLowerCase().includes(search) ||
      (u.email || '').toLowerCase().includes(search)
    );
  }, [allUsersForSearch, memberSearch]);

  const activeTeamStartupIds = React.useMemo(() => new Set(
    conversations
      .filter(conv => conv.team_id && conv.startup_id)
      .map(conv => String(conv.startup_id))
  ), [conversations]);

  const createTeamStartupOptions = React.useMemo(() => (
    userStartups.filter(startup =>
      !startup.team_conversation_exists &&
      !activeTeamStartupIds.has(String(startup.id))
    )
  ), [userStartups, activeTeamStartupIds]);

  useEffect(() => {
    if (user) {
      initializeMessaging();
    }
    return () => {
      // Remove empty conversations when leaving the page
      setConversations(prev => prev.filter(c => !!c?.last_message));
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const refreshOnlineUsers = async () => {
      try {
        const onlineUsersData = await MessageService.getOnlineUsers();
        const safeUsers = Array.isArray(onlineUsersData) ? onlineUsersData : [];
        setOnlineUsers(safeUsers.filter(u => u.id !== user.id));
      } catch (error) {
        console.error('Failed to refresh online users:', error);
      }
    };

    const interval = setInterval(refreshOnlineUsers, 5000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const getDirectParticipantIds = () => {
      const ids = conversations
        .map(conv => {
          if (!Array.isArray(conv.participants) || conv.participants.length !== 2) return null;
          return MessageService.getOtherParticipant(conv, user.id)?.id;
        })
        .filter(Boolean);

      if (currentConversation?.participants?.length === 2) {
        const activeUserId = MessageService.getOtherParticipant(currentConversation, user.id)?.id;
        if (activeUserId) ids.push(activeUserId);
      }

      return Array.from(new Set(ids));
    };

    const refreshPresence = async (force = false) => {
      const ids = getDirectParticipantIds();
      if (!ids.length) return;
      const presence = await MessageService.refreshPresenceForUsers(ids, { force });
      setPresenceByUser(prev => ({ ...prev, ...presence }));
    };

    refreshPresence();
    const interval = setInterval(() => refreshPresence(true), 30000);
    return () => clearInterval(interval);
  }, [user, conversations, currentConversation]);

  // Background polling for conversations list and active conversation messages
  useEffect(() => {
    if (!user) return;

    let timerId;
    let isMounted = true;

    const pollData = async () => {
      try {
        // Don't poll a tab nobody is looking at. Two requests every few
        // seconds per open tab was the single biggest load this app puts on
        // the server, and a hidden tab needs none of it — the effect below
        // re-polls immediately when the tab becomes visible again.
        if (document.hidden) return;

        // 1. Silently fetch conversations list
        const conversationsData = await MessageService.getConversations();
        const safeConversationsRaw = Array.isArray(conversationsData)
          ? conversationsData
          : (conversationsData && Array.isArray(conversationsData.results) ? conversationsData.results : []);
        const safeConversations = safeConversationsRaw.filter(c => !!c?.last_message || !!c?.team_id);

        if (isMounted) {
          setConversations(prev => {
            // Check if current conversation is in the fetched list
            const activeConversationInList = safeConversations.find(c => c.id === currentConversation?.id);
            let updatedConversations = safeConversations;
            if (currentConversation && !activeConversationInList) {
              // Keep the empty active conversation in the list so it doesn't vanish
              updatedConversations = [currentConversation, ...safeConversations];
            }

            // Simple comparison to check if list changed
            const hasChanged = prev.length !== updatedConversations.length ||
              updatedConversations.some((c, idx) => {
                const prevC = prev[idx];
                if (!prevC) return true;
                return prevC.id !== c.id || prevC.last_message?.id !== c.last_message?.id;
              });

            return hasChanged ? updatedConversations : prev;
          });
        }

        // 2. Silently fetch messages for current active conversation
        if (currentConversation && isMounted) {
          const messagesData = await MessageService.getMessages(currentConversation.id);
          const uniqueById = Array.isArray(messagesData)
            ? Object.values(
              messagesData.reduce((acc, msg) => {
                if (msg && msg.id != null) acc[msg.id] = msg;
                return acc;
              }, {})
            )
            : [];

          if (isMounted) {
            setMessages(prev => {
              const hasChanged = prev.length !== uniqueById.length ||
                uniqueById.some((msg, idx) => !prev[idx] || prev[idx].id !== msg.id);
              return hasChanged ? uniqueById : prev;
            });
          }
        }
      } catch (error) {
        console.error('Error during silent background polling:', error);
      } finally {
        if (isMounted) {
          timerId = setTimeout(pollData, POLL_INTERVAL_MS);
        }
      }
    };

    timerId = setTimeout(pollData, POLL_INTERVAL_MS);

    // Catch up at once when the tab comes back, so returning to it doesn't
    // sit on stale messages for a whole interval.
    const onVisible = () => {
      if (!document.hidden) {
        clearTimeout(timerId);
        pollData();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      isMounted = false;
      clearTimeout(timerId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [user, currentConversation]);

  const getConversationPresence = (conversation) => {
    // Presence should only be shown for one-to-one conversations (2 participants, no team_id)
    if (!conversation?.participants || conversation.participants.length !== 2 || conversation.team_id) return null;
    const otherUser = MessageService.getOtherParticipant(conversation, user?.id);
    return otherUser?.id ? presenceByUser[String(otherUser.id)] : null;
  };

  const isStartupFounderForConversation = (conversation) => {
    if (!conversation?.team_id || !user?.id) return false;
    if (conversation.startup_owner_id) {
      return String(conversation.startup_owner_id) === String(user.id);
    }

    const startup = userStartups.find(s => String(s.id) === String(conversation.startup_id));
    return startup?.owner?.id && String(startup.owner.id) === String(user.id);
  };

  useEffect(() => {
    const loadStartupPositions = async () => {
      if (!selectedStartup?.id) {
        setStartupPositions([]);
        setMemberAssignments({});
        return;
      }

      try {
        const response = await positionAPI.getStartupPositions(selectedStartup.id);
        const positions = response.data?.positions || (Array.isArray(response.data) ? response.data : []);
        setStartupPositions(positions);
        setMemberAssignments({});
      } catch (error) {
        console.error('Failed to load startup positions:', error);
        setStartupPositions([]);
        setMemberAssignments({});
      }
    };

    loadStartupPositions();
  }, [selectedStartup]);

  // Auto-scroll to bottom when messages or conversation changes
  useEffect(() => {
    if (chatAreaRef.current && messages.length > 0) {
      // Small delay to ensure DOM has updated
      setTimeout(() => {
        if (chatAreaRef.current) {
          chatAreaRef.current.scrollTop = chatAreaRef.current.scrollHeight;
        }
      }, 100);
    }
  }, [messages, currentConversation]);

  const initializeMessaging = async ({ autoSelectFirst = true } = {}) => {
    try {
      setLoading(true);

      // Load conversations, online users, and user's startups in parallel
      const [conversationsData, onlineUsersData, startupsData] = await Promise.all([
        MessageService.getConversations(),
        MessageService.getOnlineUsers(),
        userAPI.getUserStartups()
      ]);

      const safeConversationsRaw = Array.isArray(conversationsData)
        ? conversationsData
        : (conversationsData && Array.isArray(conversationsData.results) ? conversationsData.results : []);

      const safeConversations = safeConversationsRaw.filter(c => !!c?.last_message || !!c?.team_id);
      const safeUsers = Array.isArray(onlineUsersData) ? onlineUsersData : [];

      // Robust extraction of startups body from axios response
      const startupsBody = Array.isArray(startupsData) ? startupsData : startupsData?.data;
      let safeStartups = [];
      if (Array.isArray(startupsBody)) {
        safeStartups = startupsBody;
      } else if (startupsBody?.data && Array.isArray(startupsBody.data)) {
        safeStartups = startupsBody.data;
      } else if (startupsBody && Array.isArray(startupsBody.results)) {
        safeStartups = startupsBody.results;
      } else if (startupsBody?.startups && Array.isArray(startupsBody.startups)) {
        safeStartups = startupsBody.startups;
      }

      setConversations(safeConversations);
      setOnlineUsers(safeUsers.filter(u => u.id !== user.id)); // Exclude current user
      setUserStartups(safeStartups);

      // Select first conversation if exists and none selected
      if (autoSelectFirst && safeConversations.length > 0 && !currentConversation) {
        await selectConversation(safeConversations[0]);
      }
    } catch (error) {
      console.error('Failed to initialize messaging:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectConversation = async (conversation) => {
    try {
      setIsSidebarOpen(false); // Close sidebar immediately on mobile before loading messages
      setCurrentConversation(conversation);
      MessageService.setCurrentConversation(conversation);

      const messagesData = await MessageService.getMessages(conversation.id);
      // Ensure unique messages by id
      const uniqueById = Array.isArray(messagesData)
        ? Object.values(
          messagesData.reduce((acc, msg) => {
            if (msg && msg.id != null) acc[msg.id] = msg;
            return acc;
          }, {})
        )
        : [];
      setMessages(uniqueById);
      // We don't automatically switch tab to 'chats' anymore to allow staying in People/Teams while selecting
    } catch (error) {
      console.error('Failed to load conversation messages:', error);
    }
  };

  const selectUser = async (selectedUser) => {
    try {
      setLoading(true);
      const conversation = await MessageService.getOrCreateConversation(selectedUser.id);

      // Update conversations list if it's a new conversation
      if (!conversations.find(c => c.id === conversation.id)) {
        setConversations(prev => [conversation, ...prev]);
      }

      await selectConversation(conversation);
      setActiveTab('chats');
      setIsSidebarOpen(false); // Close sidebar on mobile
    } catch (error) {
      console.error('Failed to create conversation with user:', error);
      toast.error('Failed to start conversation');
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchTeamChat = async () => {
    if (!selectedStartup) {
      toast.error('Please select a startup');
      return;
    }
    if (selectedMembers.length === 0) {
      toast.error('Please add at least one member');
      return;
    }

    const missingAssignments = selectedMembers.some((member) => {
      const assignment = memberAssignments[member.id];
      if (!assignment?.role) return true;
      if (assignment.role === '__other__' && !assignment.customRole?.trim()) return true;
      return false;
    });

    if (missingAssignments) {
      toast.error('Please assign a position for each selected member');
      return;
    }

    try {
      // Show loading and close modal IMMEDIATELY for instant feedback
      setLoading(true);
      setIsTeamModalOpen(false);
      setActiveTab('chats');
      setIsSidebarOpen(false);

      const participantIds = selectedMembers.map(m => m.id);
      const title = selectedStartup.title;

      const memberRoles = {};
      selectedMembers.forEach(member => {
        const assignment = memberAssignments[member.id];
        memberRoles[member.id] = assignment.role === '__other__'
          ? assignment.customRole.trim()
          : assignment.role;
      });

      const conversation = await MessageService.createConversation(
        participantIds,
        title,
        selectedStartup.id,
        memberRoles
      );

      // Refresh the entire state from backend
      await initializeMessaging({ autoSelectFirst: false });
      await selectConversation(conversation);
      setActiveTab('chats');
      setIsSidebarOpen(false);

      setSelectedStartup(null);
      setSelectedMembers([]);
      setStartupPositions([]);
      setMemberAssignments({});
      setEditingConversation(null);

      // Determine specialized success message for better UX
      let successMsg = isEditMode ? 'Team updated successfully!' : 'Team chat launched!';
      if (isEditMode) {
        const removedName = conversation.removed_member_names?.[0];

        if (conversation.member_added && conversation.member_removed) {
          successMsg = 'Team members updated successfully!';
        } else if (conversation.member_added) {
          successMsg = 'New member added successfully!';
        } else if (conversation.member_removed) {
          successMsg = removedName
            ? `${removedName} removed successfully!`
            : 'Member removed successfully!';
        }
      }

      setCustomNotification({
        type: 'success',
        message: successMsg
      });
    } catch (error) {
      console.error('Failed to launch team chat:', error);

      // Even if API fails, we refresh to ensure state is clean and spinner finishes
      await initializeMessaging();

      let backendError = error.response?.data?.member_roles || error.response?.data?.detail;

      // Handle server busy scenario
      if (!backendError && error.response?.status >= 500) {
        backendError = "Server is busy, try again later.";
      }

      // Handle DRF array errors
      if (Array.isArray(backendError)) {
        backendError = backendError[0];
      }

      // Show professional error message for the end user
      const isBusy = error.response?.status >= 500;
      setCustomNotification({
        type: 'error',
        message: isBusy
          ? 'Server is busy. Please try again later.'
          : 'Unable to process your request. Please try again.'
      });
    } finally {
      // Ensure loading is off in case initializeMessaging didn't handle it
      setLoading(false);
    }
  };

  const handleEditTeamClick = async (conversation) => {
    try {
      setIsEditTeamLoading(true);
      setIsSidebarOpen(false);
      setIsEditMode(true);
      setEditingConversation(conversation);

      // Prefer the backend relationship over title matching. Older chats may have titles like "Name Team".
      const normalizedConversationTitle = (conversation.startup_title || conversation.title || '')
        .replace(/\s+Team$/i, '')
        .trim()
        .toLowerCase();
      const startup = userStartups.find(s => String(s.id) === String(conversation.startup_id))
        || userStartups.find(s => s.title?.trim().toLowerCase() === normalizedConversationTitle)
        || (conversation.startup_id ? {
          id: conversation.startup_id,
          title: conversation.startup_title || conversation.title?.replace(/\s+Team$/i, '') || conversation.title
        } : null);
      if (!startup) {
        setCustomNotification({ type: 'error', message: "Could not find associated startup" });
        return;
      }

      setSelectedStartup(startup);

      const users = await MessageService.getAllUsers();
      const filteredUsers = users.filter(u => u.id !== user?.id);

      // Pre-populate members and roles
      const teamRoles = conversation.team_roles || {};
      const selectedMems = [];
      const assignments = {};

      Object.keys(teamRoles).forEach(userId => {
        const memberUser = users.find(u => u.id === userId);
        if (memberUser && userId !== user?.id) {
          selectedMems.push(memberUser);
          assignments[userId] = {
            role: teamRoles[userId],
            customRole: ''
          };
        }
      });

      // Sort users: selected first
      const sortedUsers = [...filteredUsers].sort((a, b) => {
        const aSelected = Object.keys(teamRoles).includes(a.id);
        const bSelected = Object.keys(teamRoles).includes(b.id);
        if (aSelected && !bSelected) return -1;
        if (!aSelected && bSelected) return 1;
        return a.username.localeCompare(b.username);
      });

      setAllUsersForSearch(sortedUsers);
      setSelectedMembers(selectedMems);
      setMemberAssignments(assignments);
      setIsTeamModalOpen(true);
    } catch (error) {
      console.error("Failed to setup edit mode:", error);
      setCustomNotification({ type: 'error', message: "Failed to load team data" });
    } finally {
      setIsEditTeamLoading(false);
    }
  };

  const closeTeamModal = () => {
    setIsTeamModalOpen(false);
    setIsEditMode(false);
    setEditingConversation(null);
    setIsRemoveTeamConfirmOpen(false);
  };

  const handleRemoveTeamChat = async () => {
    if (!editingConversation?.id) return;
    const conversationId = editingConversation.id;

    try {
      // Close popups immediately for instant feedback
      setIsRemoveTeamConfirmOpen(false);
      setIsTeamModalOpen(false);

      setLoading(true);
      await MessageService.removeTeamConversation(conversationId);

      setConversations(prev => prev.filter(conv => conv.id !== conversationId));
      if (currentConversation?.id === conversationId) {
        setCurrentConversation(null);
        setMessages([]);
        MessageService.setCurrentConversation(null);
      }

      // Final cleanup
      setIsEditMode(false);
      setEditingConversation(null);

      await initializeMessaging();
      setCustomNotification({
        type: 'success',
        message: 'Team and associated chat removed successfully'
      });
    } catch (error) {
      console.error('Failed to remove team chat:', error);

      // Professional error messaging for the end user
      const isBusy = error.response?.status >= 500;
      setCustomNotification({
        type: 'error',
        message: isBusy
          ? 'Server is busy. Please try again in a moment.'
          : 'Unable to process your request. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (inputMessage.trim() !== '' && currentConversation?.can_send !== false && user) {
      try {
        const newMessage = await MessageService.sendMessage(currentConversation.id, inputMessage.trim());
        // Append safely without creating duplicates (by id)
        setMessages(prev => {
          if (newMessage?.id && prev.some(m => m.id === newMessage.id)) {
            return prev;
          }
          return [...prev, newMessage];
        });
        setInputMessage('');

        // Update conversation in the list to show latest message
        setConversations(prev => prev.map(conv =>
          conv.id === currentConversation.id
            ? { ...conv, last_message: newMessage, updated_at: newMessage.created_at }
            : conv
        ));
      } catch (error) {
        console.error('Failed to send message:', error);
      }
    }
  };

  const selectedMemberIds = React.useMemo(
    () => new Set(selectedMembers.map(member => member.id)),
    [selectedMembers]
  );

  const positionOptions = React.useMemo(() => Array.from(
    new Set(
      startupPositions
        .map((position) => position?.title?.trim())
        .filter(Boolean)
    )
  ), [startupPositions]);

  const updateMemberAssignment = React.useCallback((memberId, updates) => {
    setMemberAssignments((prev) => ({
      ...prev,
      [memberId]: {
        role: '',
        customRole: '',
        ...(prev[memberId] || {}),
        ...updates
      }
    }));
  }, []);

  const handleToggleMember = React.useCallback((member) => {
    setSelectedMembers(prev => {
      const isSelected = prev.some(selected => selected.id === member.id);
      return isSelected
        ? prev.filter(selected => selected.id !== member.id)
        : [...prev, member];
    });

    setMemberAssignments(prev => {
      if (prev[member.id]) {
        const updated = { ...prev };
        delete updated[member.id];
        return updated;
      }

      return {
        ...prev,
        [member.id]: { role: '', customRole: '' }
      };
    });
  }, []);

  const handleSelectRole = React.useCallback((memberId, role) => {
    updateMemberAssignment(memberId, { role, customRole: '' });
  }, [updateMemberAssignment]);

  const handleCustomRoleChange = React.useCallback((memberId, customRole) => {
    updateMemberAssignment(memberId, { customRole });
  }, [updateMemberAssignment]);

  return (
    <>
      <Navbar />

      <div className={styles.page}>
        {customNotification && (
          <div className={styles.toast} role="status" aria-live="polite">
            {customNotification.message}
          </div>
        )}

        <div className={styles.wrapper}>
          <div
            className={cn(styles.overlay, isSidebarOpen && styles.overlayActive)}
            onClick={() => setIsSidebarOpen(false)}
          />

          {/* ── Sidebar ─────────────────────────────────────────────── */}
          <aside
            className={cn(styles.sidebar, isSidebarOpen && styles.sidebarOpen)}
            onClick={(e) => {
              /* Tapping the empty part of the sidebar closes it on mobile.
                 Marked regions keep it open. This used to match on CSS class
                 names, which CSS Modules hashes — hence the data attribute. */
              if (e.target.closest("[data-keep-open]")) return;
              if (window.innerWidth <= 860) setIsSidebarOpen(false);
            }}
          >
            <div className={styles.sidebarHeader}>
              <button
                type="button"
                className={styles.mobileClose}
                onClick={() => setIsSidebarOpen(false)}
                aria-label="Close conversations"
              >
                <CloseIcon />
              </button>

              <div className={styles.searchWrap} data-keep-open>
                <SearchIcon className={styles.searchIcon} />
                <input
                  type="search"
                  className={styles.search}
                  placeholder="Search conversations"
                  aria-label="Search conversations"
                  value={sidebarSearch}
                  onChange={(e) => setSidebarSearch(e.target.value)}
                />
              </div>

              <div className={styles.tabs} role="tablist" data-keep-open>
                {[
                  ["chats", "Chats"],
                  ["people", "People"],
                  ["teams", "Teams"],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === key}
                    className={cn(styles.tab, activeTab === key && styles.tabActive)}
                    onClick={() => setActiveTab(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.sidebarBody}>
              {!loading && activeTab === "chats" && (
                <>
                  <p className={styles.sectionTitle}>Recent</p>
                  {conversations
                    .filter((c) =>
                      MessageService.getConversationTitle(c, user?.id)
                        .toLowerCase()
                        .includes(sidebarSearch.toLowerCase())
                    )
                    .map((conv) => {
                      const title = MessageService.getConversationTitle(conv, user?.id);
                      const lastMsg = conv.last_message?.content || "No messages yet";
                      const presence = getConversationPresence(conv);
                      return (
                        <button
                          type="button"
                          key={conv.id}
                          data-keep-open
                          className={cn(
                            styles.item,
                            currentConversation?.id === conv.id && styles.itemActive
                          )}
                          onClick={() => selectConversation(conv)}
                        >
                          <span className={styles.avatarWrap}>
                            <span className={styles.avatar}>
                              {title.charAt(0).toUpperCase()}
                            </span>
                            {presence && (
                              <span
                                className={cn(
                                  styles.dot,
                                  !presence.is_online && styles.dotOffline
                                )}
                              />
                            )}
                          </span>
                          <span className={styles.itemBody}>
                            <span className={styles.itemTop}>
                              <span className={styles.itemName}>{title}</span>
                              <span className={styles.itemTime}>
                                {new Date(conv.updated_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </span>
                            <span className={styles.itemSnippet}>{lastMsg}</span>
                          </span>
                        </button>
                      );
                    })}
                </>
              )}

              {!loading && activeTab === "people" && (
                <>
                  <p className={styles.sectionTitle}>Online now</p>
                  {onlineUsers
                    .filter((u) =>
                      u.username.toLowerCase().includes(sidebarSearch.toLowerCase())
                    )
                    .map((u) => (
                      <button
                        type="button"
                        key={u.id}
                        data-keep-open
                        className={styles.item}
                        onClick={() => selectUser(u)}
                      >
                        <span className={styles.avatarWrap}>
                          <span className={styles.avatar}>
                            {u.username.charAt(0).toUpperCase()}
                          </span>
                          <span className={styles.dot} />
                        </span>
                        <span className={styles.itemBody}>
                          <span className={styles.itemName}>{u.username}</span>
                          <span className={styles.itemSnippet}>{u.email}</span>
                        </span>
                      </button>
                    ))}
                </>
              )}

              {!loading && activeTab === "teams" && (
                <>
                  {isEntrepreneur && isEntrepreneur() && (
                    <div className={styles.teamCard} data-keep-open>
                      <p className={styles.teamCardTitle}>
                        <TeamIcon width="18" height="18" />
                        Team building
                      </p>
                      <p className={styles.teamCardDesc}>
                        Create a team around one of your startups and work with
                        them in one place.
                      </p>
                      <Button
                        size="sm"
                        onClick={async () => {
                          setIsEditMode(false);
                          setEditingConversation(null);
                          setSelectedStartup(null);
                          setSelectedMembers([]);
                          setMemberAssignments({});
                          setIsTeamModalOpen(true);
                          try {
                            const users = await MessageService.getAllUsers();
                            setAllUsersForSearch(users.filter((u) => u.id !== user?.id));
                          } catch (e) {
                            console.error("Failed to load users for team modal:", e);
                          }
                        }}
                      >
                        Create a team
                      </Button>
                    </div>
                  )}

                  <p className={styles.sectionTitle}>Startup teams</p>
                  {conversations
                    .filter((c) => c.team_id)
                    .map((conv) => (
                      <div
                        key={conv.id}
                        data-keep-open
                        className={cn(
                          styles.item,
                          currentConversation?.id === conv.id && styles.itemActive
                        )}
                        onClick={() => selectConversation(conv)}
                      >
                        <span className={styles.avatarWrap}>
                          <span className={styles.avatar}>
                            <TeamIcon width="18" height="18" />
                          </span>
                        </span>
                        <span className={styles.itemBody}>
                          <span className={styles.itemName}>{conv.title}</span>
                        </span>
                        {isStartupFounderForConversation(conv) && (
                          <button
                            type="button"
                            className={styles.mobileClose}
                            style={{ display: "grid", width: "2rem", height: "2rem" }}
                            aria-label={`Edit ${conv.title}`}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleEditTeamClick(conv);
                            }}
                          >
                            <DotsIcon width="16" height="16" />
                          </button>
                        )}
                      </div>
                    ))}
                </>
              )}
            </div>
          </aside>

          {/* ── Chat ────────────────────────────────────────────────── */}
          <main className={styles.chat}>
            {loading || isEditTeamLoading ? (
              <div className={styles.centre} role="status" aria-live="polite">
                <div className={styles.spinner} aria-hidden="true" />
              </div>
            ) : currentConversation ? (
              <>
                {(() => {
                  const activePresence = getConversationPresence(currentConversation);
                  const activeStatus = activePresence
                    ? MessageService.formatPresenceLabel(activePresence)
                    : "";
                  const title = MessageService.getConversationTitle(
                    currentConversation,
                    user?.id
                  );
                  return (
                    <header className={styles.chatHeader}>
                      <button
                        type="button"
                        className={styles.hamburger}
                        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                        aria-label="Open conversations"
                      >
                        <MenuIcon />
                      </button>
                      <span className={styles.avatar}>
                        {title.charAt(0).toUpperCase()}
                      </span>
                      <div className={styles.headerInfo}>
                        <span className={styles.headerName}>{title}</span>
                        {activeStatus && (
                          <span
                            className={cn(
                              styles.headerStatus,
                              activeStatus !== "Online" && styles.headerStatusOffline
                            )}
                          >
                            {activeStatus}
                          </span>
                        )}
                      </div>
                    </header>
                  );
                })()}

                <div className={styles.viewport} ref={chatAreaRef}>
                  {messages.map((msg, idx) => {
                    const msgDateLabel = getDateLabel(msg.created_at);
                    const prevMsgDateLabel =
                      idx > 0 ? getDateLabel(messages[idx - 1].created_at) : null;
                    const showDateSeparator = msgDateLabel !== prevMsgDateLabel;

                    const dateSeparator = showDateSeparator && (
                      <span className={styles.dayLabel}>{msgDateLabel}</span>
                    );

                    if (msg.is_system) {
                      return (
                        <React.Fragment key={msg.id || idx}>
                          {dateSeparator}
                          <p className={styles.systemRow}>{msg.content}</p>
                        </React.Fragment>
                      );
                    }

                    const senderId = msg.sender?.id || msg.sender;
                    const isSelf = senderId === user?.id;
                    const role = currentConversation?.team_roles?.[senderId];
                    const senderName =
                      msg.sender?.username || (isSelf ? user?.username : null) || "User";
                    const displayName = role ? `${senderName} (${role})` : senderName;

                    return (
                      <React.Fragment key={msg.id || idx}>
                        {dateSeparator}
                        <div
                          className={cn(
                            styles.bubbleWrap,
                            isSelf && styles.bubbleWrapSelf
                          )}
                        >
                          <span className={styles.sender}>
                            {isSelf ? "You" : displayName}
                          </span>
                          <div className={cn(styles.bubble, isSelf && styles.bubbleSelf)}>
                            {msg.content}
                            <span className={styles.bubbleFooter}>
                              <span className={styles.time}>
                                {new Date(msg.created_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </span>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>

                <div className={styles.composer}>
                  <div className={styles.composerField}>
                    <textarea
                      rows={1}
                      className={styles.composerInput}
                      placeholder={
                        currentConversation?.can_send === false
                          ? "You were removed from this team"
                          : "Write a message"
                      }
                      aria-label="Message"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyDown={(e) => {
                        /* Enter sends, Shift+Enter makes a new line. */
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          if (currentConversation?.can_send !== false) handleSendMessage();
                        }
                      }}
                      disabled={currentConversation?.can_send === false}
                    />
                  </div>
                  <button
                    type="button"
                    className={styles.send}
                    onClick={handleSendMessage}
                    disabled={
                      !inputMessage.trim() || currentConversation?.can_send === false
                    }
                    aria-label="Send message"
                  >
                    <SendIcon />
                  </button>
                </div>
              </>
            ) : (
              <div className={styles.centre}>
                <button
                  type="button"
                  className={styles.hamburger}
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  aria-label="Open conversations"
                >
                  <MenuIcon />
                </button>
                <p className={styles.centreTitle}>No conversation open</p>
                <p className={styles.centreText}>
                  Pick someone from the list to start talking, or create a team
                  around one of your startups.
                </p>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ── Team modal ────────────────────────────────────────────────── */}
      {isTeamModalOpen && (
        <div className={styles.modalOverlay} onClick={closeTeamModal}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sl-team-title"
            onClick={(e) => {
              e.stopPropagation();
              if (isStartupDropdownOpen) setIsStartupDropdownOpen(false);
            }}
          >
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle} id="sl-team-title">
                {isEditMode ? "Edit team" : "Build your team"}
              </h2>
              <button
                type="button"
                className={styles.modalClose}
                onClick={closeTeamModal}
                aria-label="Close"
              >
                <CloseIcon />
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.field}>
                <span className={styles.label}>Startup</span>
                <div className={styles.dropdown}>
                  <button
                    type="button"
                    className={styles.dropdownButton}
                    disabled={isEditMode}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsStartupDropdownOpen(!isStartupDropdownOpen);
                    }}
                  >
                    <span>
                      {selectedStartup ? selectedStartup.title : "Choose a startup"}
                    </span>
                    <ChevronIcon
                      className={cn(
                        styles.chevron,
                        isStartupDropdownOpen && styles.chevronOpen
                      )}
                    />
                  </button>

                  {isStartupDropdownOpen && (
                    <div className={styles.dropdownList}>
                      {(isEditMode ? userStartups : createTeamStartupOptions).length ===
                      0 ? (
                        <p className={styles.dropdownItem}>
                          {isEditMode
                            ? "You haven't created a startup yet."
                            : "Every eligible startup already has a team."}
                        </p>
                      ) : (
                        (isEditMode ? userStartups : createTeamStartupOptions).map((s) => (
                          <button
                            type="button"
                            key={s.id}
                            className={styles.dropdownItem}
                            onClick={() => {
                              setSelectedStartup(s);
                              setIsStartupDropdownOpen(false);
                            }}
                          >
                            {s.title}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.field}>
                <span className={styles.label}>
                  Members
                  {selectedMembers.length > 0 && ` — ${selectedMembers.length} selected`}
                </span>

                <div className={styles.searchWrap} style={{ marginBottom: "0.75rem" }}>
                  <SearchIcon className={styles.searchIcon} />
                  <input
                    type="search"
                    className={styles.search}
                    placeholder="Search by name or username"
                    aria-label="Search people"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                  />
                </div>

                <div className={styles.memberList}>
                  {filteredMembers.map((member) => (
                    <TeamMemberRow
                      key={member.id}
                      member={member}
                      isSelected={selectedMemberIds.has(member.id)}
                      assignment={
                        memberAssignments[member.id] || { role: "", customRole: "" }
                      }
                      positionOptions={positionOptions}
                      onToggleMember={handleToggleMember}
                      onSelectRole={handleSelectRole}
                      onCustomRoleChange={handleCustomRoleChange}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className={styles.modalFooter}>
              {isEditMode && (
                <Button
                  variant="danger"
                  style={{ marginRight: "auto" }}
                  onClick={() => setIsRemoveTeamConfirmOpen(true)}
                >
                  Remove team
                </Button>
              )}
              {!isEditMode && (
                <Button variant="secondary" onClick={closeTeamModal}>
                  Cancel
                </Button>
              )}
              <Button
                onClick={handleLaunchTeamChat}
                disabled={!selectedStartup || selectedMembers.length === 0}
              >
                {isEditMode ? "Save changes" : "Create team"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Remove confirmation ───────────────────────────────────────── */}
      {isRemoveTeamConfirmOpen && (
        <div
          className={styles.modalOverlay}
          onClick={() => setIsRemoveTeamConfirmOpen(false)}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sl-remove-title"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(26rem, 100%)" }}
          >
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle} id="sl-remove-title">
                Remove this team?
              </h2>
            </div>
            <div className={styles.modalBody}>
              <p className={styles.centreText} style={{ maxWidth: "none" }}>
                The team chat and its history go with it. This cannot be undone.
              </p>
            </div>
            <div className={styles.modalFooter}>
              <Button
                variant="secondary"
                onClick={() => setIsRemoveTeamConfirmOpen(false)}
              >
                Keep it
              </Button>
              <Button variant="danger" onClick={handleRemoveTeamChat}>
                Remove team
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MessageDark;
