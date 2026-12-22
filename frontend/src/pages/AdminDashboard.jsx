import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

import {
  ArrowRight,
  UserRound,
  ShieldCheck,
  Megaphone,
  Boxes,
  Tags,
  Users,
  ClipboardList,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Plus,
  LayoutDashboard,
  PackageX,
  Handshake,
  RefreshCw,
  Search,
  Bell,
  BellRing,
  Check,
  Trash2,
  Send,
  Mail,
  Image as ImageIcon,
  MessageSquare,
  MessageSquareText,
  Paperclip,
  Truck,
} from "lucide-react";

import { API_BASE_URL, getAuthToken } from "../utils/api.js";
import { fetchProducts } from "../utils/store.js";
import AdminOrdersPanel from "./AdminOrdersPanel.jsx";

import {
  Brand,
  ProductDetailsForm,
  AdminProductSubmissions,
  CustomerProductsAdmin,
  Stat,
} from "./StoreComponents.jsx";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const getArray = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.affiliates)) return data.affiliates;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.users)) return data.users;
  return [];
};

const normalizeSearch = (value) =>
  String(value ?? "").toLowerCase().trim().replace(/\s+/g, " ");

const matchesSearch = (searchableText, query) => {
  const text = normalizeSearch(searchableText);
  const search = normalizeSearch(query);

  if (!text || !search) return false;
  if (text.includes(search)) return true;

  return search.split(" ").every((word) => text.includes(word));
};

const isProductOutOfStock = (product) => {
  const stock = product.stock_quantity ?? product.stock ?? null;

  if (stock !== null && stock !== "") {
    return Number(stock) <= 0;
  }

  return product.in_stock === false;
};

const getUserRole = (user) =>
  String(
    user.role ||
      user.user_type ||
      user.account_type ||
      user.profile?.role ||
      user.user_profile?.role ||
      ""
  )
    .toLowerCase()
    .trim();

const isSeller = (user) => {
  const role = getUserRole(user);

  return (
    role === "seller" ||
    role === "vendor" ||
    user.is_seller === true ||
    user.is_vendor === true
  );
};

const isAffiliate = (user) => {
  const role = getUserRole(user);

  return (
    role === "affiliate" ||
    role === "affiliater" ||
    role === "affiliate marketer" ||
    user.is_affiliate === true ||
    user.is_affiliater === true
  );
};

const getCustomerName = (customer) =>
  customer.name ||
  customer.full_name ||
  `${customer.first_name || ""} ${customer.last_name || ""}`.trim() ||
  customer.username ||
  "Customer";

const getErrorMessage = (data, fallback) =>
  data?.detail || data?.error || data?.message || fallback;

const readResponse = async (response) => {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    console.error("Invalid API Response:", {
      url: response.url,
      status: response.status,
      contentType: response.headers.get("content-type"),
      responseBody: text.slice(0, 1000),
    });

    throw new Error(
      `Invalid server response (${response.status}). Check Django terminal and browser console.`
    );
  }
};

function AdminDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [active, setActive] = useState(
    location.state?.activeSection || "Dashboard"
  );

  useEffect(() => {
    if (location.state?.activeSection) {
      setActive(location.state.activeSection);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const [mobileOpen, setMobileOpen] = useState(false);

  const [productsList, setProductsList] = useState([]);
  const [usersList, setUsersList] = useState([]);

  const [productsLoading, setProductsLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);

  const [productsError, setProductsError] = useState("");
  const [usersError, setUsersError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchNotice, setSearchNotice] = useState("");

  // AFFILIATE MEMBERS
  const [affiliateMembers, setAffiliateMembers] = useState([]);
  const [affiliateLoading, setAffiliateLoading] = useState(false);
  const [affiliateError, setAffiliateError] = useState("");
  const [affiliateMessage, setAffiliateMessage] = useState("");
  const [affiliateSearch, setAffiliateSearch] = useState("");
  const [affiliateSyncing, setAffiliateSyncing] = useState(false);

  // NOTIFICATIONS
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationFilter, setNotificationFilter] = useState("all");
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");

  // ANNOUNCEMENT
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementText, setAnnouncementText] = useState("");
  const [announcementRecipient, setAnnouncementRecipient] = useState("all");
  const [announcementImage, setAnnouncementImage] = useState(null);
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  // SUCCESS POPUP
  const [successPopup, setSuccessPopup] = useState("");

  // PRIVATE IMAGE CHAT
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [chatText, setChatText] = useState("");
  const [chatImage, setChatImage] = useState(null);

  const adminUser = {
    name: user?.name || user?.full_name || "Administrator",
    email: user?.email || "admin@zaylo.com",
  };

  const nav = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Product Details", icon: Plus },
    { name: "Products", icon: Boxes },
    { name: "Orders & Shipments", icon: Truck },
    { name: "Requests", icon: ClipboardList },
    { name: "Total Users", icon: Users },
    { name: "Affiliaters", icon: Handshake },
    { name: "Customer Enquiries", icon: MessageSquareText },
    { name: "Image Chat", icon: MessageSquare },
    { name: "Notifications", icon: Bell },
    { name: "Profile", icon: UserRound },
  ];

  const getAuthHeaders = () => {
    const token = getAuthToken();

    if (!token) {
      throw new Error("Access token missing. Please login again.");
    }

    return {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  // CUSTOMER ENQUIRIES
  const [customerEnquiries, setCustomerEnquiries] = useState([]);
  const [enquiriesLoading, setEnquiriesLoading] = useState(false);
  const [enquiriesError, setEnquiriesError] = useState("");
  const [enquiriesMessage, setEnquiriesMessage] = useState("");
  const [enquirySearch, setEnquirySearch] = useState("");
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState("all");
  const [enquiryUpdating, setEnquiryUpdating] = useState(null);
  const [enquiryReplies, setEnquiryReplies] = useState({});
  const [enquiriesPage, setEnquiriesPage] = useState(1);
  const [expandedMessageId, setExpandedMessageId] = useState(null);

  // LOAD PRODUCTS
  const loadProducts = async () => {
    setProductsLoading(true);
    setProductsError("");

    try {
      const response = await fetchProducts();
      setProductsList(getArray(response));
    } catch (error) {
      console.error("Products API Error:", error);
      setProductsError(error.message || "Unable to load products.");
      setProductsList([]);
    } finally {
      setProductsLoading(false);
    }
  };

  // LOAD USERS
  const loadUsers = async () => {
    setUsersLoading(true);
    setUsersError("");

    try {
      const response = await fetch(`${API_BASE_URL}/users/admin/users/`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, `Users API failed: ${response.status}`)
        );
      }

      setUsersList(Array.isArray(result.users) ? result.users : []);
    } catch (error) {
      console.error("Users API Error:", error);
      setUsersError(error.message || "Unable to load users.");
      setUsersList([]);
    } finally {
      setUsersLoading(false);
    }
  };

  // LOAD AFFILIATERS FROM SEPARATE DJANGO APP
  const loadAffiliates = async ({ sync = true } = {}) => {
    setAffiliateLoading(true);
    setAffiliateError("");

    try {
      const url = sync
        ? `${API_BASE_URL}/affiliaters/`
        : `${API_BASE_URL}/affiliaters/?sync=0`;

      const response = await fetch(url, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            result,
            `Affiliaters API failed: ${response.status}`
          )
        );
      }

      setAffiliateMembers(getArray(result));

      if (result?.sync?.synced === false && result?.sync?.error) {
        setAffiliateError(
          `Showing saved affiliates (live sync skipped: ${result.sync.error})`
        );
      }
    } catch (error) {
      console.error("Affiliaters API Error:", error);

      setAffiliateError(
        error.message || "Unable to load affiliate registrations."
      );

      setAffiliateMembers([]);
    } finally {
      setAffiliateLoading(false);
    }
  };

  // SYNC AFFILIATERS FROM SOURCE APPLICATION
  const syncAffiliates = async () => {
    setAffiliateSyncing(true);
    setAffiliateError("");
    setAffiliateMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/affiliaters/sync/`, {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            result,
            "Unable to sync affiliate registrations."
          )
        );
      }

      const syncData = result?.data;
      setAffiliateMessage(
        syncData && typeof syncData.received === "number"
          ? `Synced ${syncData.received} affiliate(s) (${syncData.created} new, ${syncData.updated} updated).`
          : result.message || "Affiliate registrations synced successfully."
      );

      if (Array.isArray(result.affiliates)) {
        setAffiliateMembers(result.affiliates);
      } else {
        await loadAffiliates({ sync: false });
      }
    } catch (error) {
      console.error("Affiliaters Sync Error:", error);

      setAffiliateError(
        error.message || "Unable to sync affiliate registrations."
      );
    } finally {
      setAffiliateSyncing(false);
    }
  };

  // LOAD NOTIFICATIONS
  const loadNotifications = async (filter = "all") => {
    setNotificationLoading(true);
    setNotificationError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/users/notifications/?filter=${filter}`,
        {
          method: "GET",
          headers: getAuthHeaders(),
        }
      );

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            result,
            `Notifications API failed: ${response.status}`
          )
        );
      }

      setNotifications(
        Array.isArray(result.notifications) ? result.notifications : []
      );

      setUnreadCount(Number(result.unread_count || 0));
    } catch (error) {
      console.error("Notifications API Error:", error);
      setNotificationError(error.message || "Unable to load notifications.");
    } finally {
      setNotificationLoading(false);
    }
  };

  // UPDATE NOTIFICATION READ STATUS
  const updateNotification = async (notificationId, isRead) => {
    setNotificationError("");
    setNotificationMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/users/notifications/${notificationId}/`,
        {
          method: "PATCH",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ is_read: isRead }),
        }
      );

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "Unable to update notification.")
        );
      }

      await loadNotifications(notificationFilter);
      setNotificationMessage("Notification updated successfully.");
    } catch (error) {
      console.error("Update Notification Error:", error);
      setNotificationError(
        error.message || "Unable to update notification."
      );
    }
  };

  // DELETE NOTIFICATION
  const deleteNotification = async (notificationId) => {
    setNotificationError("");
    setNotificationMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/users/notifications/${notificationId}/delete/`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "Unable to delete notification.")
        );
      }

      await loadNotifications(notificationFilter);
      setNotificationMessage("Notification deleted successfully.");
    } catch (error) {
      console.error("Delete Notification Error:", error);
      setNotificationError(
        error.message || "Unable to delete notification."
      );
    }
  };

  // SELECT ANNOUNCEMENT IMAGE
  const handleAnnouncementImage = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setAnnouncementImage(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setNotificationError("Please select a valid image.");
      event.target.value = "";
      setAnnouncementImage(null);
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setNotificationError("Image must be smaller than 5 MB.");
      event.target.value = "";
      setAnnouncementImage(null);
      return;
    }

    setNotificationError("");
    setAnnouncementImage(file);
  };

  // SEND ANNOUNCEMENT WITH IMAGE
  const sendAnnouncement = async (event) => {
    event.preventDefault();

    const title = announcementTitle.trim();
    const message = announcementText.trim();

    if (!title || !message) {
      setNotificationError("Please enter both a title and a message.");
      return;
    }

    setSendingAnnouncement(true);
    setNotificationError("");
    setNotificationMessage("");
    setSuccessPopup("");

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("message", message);

      if (announcementRecipient === "customers") {
        if (customersList.length === 0) {
          setNotificationError("No active customers found.");
          setSendingAnnouncement(false);
          return;
        }
        formData.append("recipient_type", "customer");
      } else if (announcementRecipient === "affiliates") {
        formData.append("recipient_type", "zp-affiliate");
      } else if (announcementRecipient === "all") {
        formData.append("recipient_type", "all");
      } else if (announcementRecipient.startsWith("affiliate:")) {
        formData.append("recipient_type", "zp-affiliate");
        formData.append(
          "affiliate_ids",
          announcementRecipient.replace("affiliate:", "")
        );
      } else {
        formData.append("recipient_type", "customer");
        formData.append(
          "recipient_ids",
          announcementRecipient.replace("user:", "")
        );
      }

      if (announcementImage) {
        formData.append("image", announcementImage);
      }

      const response = await fetch(
        `${API_BASE_URL}/users/notifications/send/`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: formData,
        }
      );

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "Unable to send announcement.")
        );
      }

      const recipientCount =
        result.recipients_count ?? result.sent_count ?? 0;

      setAnnouncementTitle("");
      setAnnouncementText("");
      setAnnouncementRecipient("all");
      setAnnouncementImage(null);

      const imageInput = document.getElementById("announcement-image");
      if (imageInput) imageInput.value = "";

      setSuccessPopup(
        `Announcement sent successfully to ${recipientCount} user(s)!`
      );

      await loadNotifications(notificationFilter);
    } catch (error) {
      console.error("Send Announcement Error:", error);
      setNotificationError(error.message || "Unable to send announcement.");
    } finally {
      setSendingAnnouncement(false);
    }
  };

  // LOAD CUSTOMER ENQUIRIES
  const loadCustomerEnquiries = async () => {
    setEnquiriesLoading(true);
    setEnquiriesError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/users/admin/enquiries/`,
        {
          method: "GET",
          headers: getAuthHeaders(),
        }
      );

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "Unable to load customer enquiries.")
        );
      }

      const enquiryList = Array.isArray(result)
        ? result
        : result.enquiries || result.results || [];

      setCustomerEnquiries(enquiryList);

      setEnquiryReplies(
        Object.fromEntries(
          enquiryList.map((item) => [item.id, item.admin_reply || ""])
        )
      );
    } catch (error) {
      console.error("Customer Enquiries Error:", error);
      setEnquiriesError(
        error.message || "Unable to load customer enquiries."
      );
    } finally {
      setEnquiriesLoading(false);
    }
  };

  // UPDATE CUSTOMER ENQUIRY
  const updateCustomerEnquiry = async (enquiryId, updates) => {
    setEnquiryUpdating(enquiryId);
    setEnquiriesError("");
    setEnquiriesMessage("");

    try {
      const token = getAuthToken();

      if (!token) {
        throw new Error("Please login again.");
      }

      const response = await fetch(
        `${API_BASE_URL}/users/admin/enquiries/${enquiryId}/`,
        {
          method: "PATCH",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(updates),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || result.detail || "Unable to update enquiry."
        );
      }

      if (updates.admin_reply !== undefined) {
        if (result.notification_created) {
          setEnquiriesMessage(
            "Reply saved successfully! Customer notification created."
          );
        } else {
          setEnquiriesMessage(
            "Reply saved, but no new notification was created."
          );
        }
      } else {
        setEnquiriesMessage("Enquiry status updated successfully.");
      }

      await loadCustomerEnquiries();
    } catch (error) {
      console.error("Customer Enquiry Update:", error);
      setEnquiriesError(error.message);
    } finally {
      setEnquiryUpdating(null);
    }
  };

  // LOAD CHAT MESSAGES
  const loadChatMessages = async (userId, showLoader = true) => {
    if (!userId) return;

    if (showLoader) setChatLoading(true);
    setChatError("");

    try {
      const response = await fetch(`${API_BASE_URL}/users/chat/${userId}/`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "Unable to load chat messages.")
        );
      }

      setChatMessages(
        Array.isArray(result) ? result : result.messages || []
      );
    } catch (error) {
      console.error("Chat Loading Error:", error);
      setChatError(error.message || "Unable to load messages.");
    } finally {
      if (showLoader) setChatLoading(false);
    }
  };

  // OPEN A USER CONVERSATION
  const openChat = async (customer) => {
    setSelectedChatUser(customer);
    setChatMessages([]);
    setChatText("");
    setChatImage(null);
    setChatError("");

    await loadChatMessages(customer.id);
  };

  // SELECT CHAT IMAGE
  const handleChatImage = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setChatImage(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setChatError("Please select a valid image.");
      event.target.value = "";
      setChatImage(null);
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setChatError("Image must be smaller than 5 MB.");
      event.target.value = "";
      setChatImage(null);
      return;
    }

    setChatError("");
    setChatImage(file);
  };

  // SEND CHAT MESSAGE OR IMAGE
  const sendChatMessage = async (event) => {
    event.preventDefault();

    if (!selectedChatUser) return;

    const message = chatText.trim();

    if (!message && !chatImage) {
      setChatError("Please type a message or select an image.");
      return;
    }

    setChatSending(true);
    setChatError("");

    try {
      const formData = new FormData();
      formData.append("message", message);

      if (chatImage) {
        formData.append("image", chatImage);
      }

      const response = await fetch(
        `${API_BASE_URL}/users/chat/${selectedChatUser.id}/`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: formData,
        }
      );

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "Unable to send message.")
        );
      }

      setChatText("");
      setChatImage(null);

      const imageInput = document.getElementById("admin-chat-image");
      if (imageInput) imageInput.value = "";

      await loadChatMessages(selectedChatUser.id, false);
    } catch (error) {
      console.error("Send Chat Message Error:", error);
      setChatError(error.message || "Unable to send message.");
    } finally {
      setChatSending(false);
    }
  };

  // INITIAL LOAD
  useEffect(() => {
    loadProducts();
    loadUsers();
    loadAffiliates({ sync: false });
    loadNotifications("all");
  }, []);

  // LOAD AFFILIATES WHEN SECTION OPENS
  useEffect(() => {
    if (active === "Affiliaters") {
      loadAffiliates();
    }
  }, [active]);

  useEffect(() => {
    if (active === "Notifications") {
      loadNotifications(notificationFilter);
    }
  }, [active, notificationFilter]);

  useEffect(() => {
    if (
      active === "Customer Enquiries" ||
      active === "Customer Enquiry"
    ) {
      loadCustomerEnquiries();
    }
  }, [active]);

  // REFRESH OPEN CHAT
  useEffect(() => {
    if (active !== "Image Chat" || !selectedChatUser) return;

    const interval = window.setInterval(() => {
      loadChatMessages(selectedChatUser.id, false);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [active, selectedChatUser]);

  // CATEGORIES
  const categoriesList = useMemo(() => {
    const categories = productsList
      .map((product) => product.category)
      .filter(Boolean)
      .map((category) => String(category).trim());

    return [...new Set(categories)].sort();
  }, [productsList]);

  // DASHBOARD DATA
  const outOfStockProducts = useMemo(
    () => productsList.filter(isProductOutOfStock),
    [productsList]
  );

  const zpAffiliateMembers = useMemo(
    () =>
      affiliateMembers.filter(
        (affiliate) =>
          String(affiliate.role || "ZP-Affiliate")
            .trim()
            .toLowerCase() === "zp-affiliate"
      ),
    [affiliateMembers]
  );

  const customersList = useMemo(
    () =>
      usersList.filter(
        (customer) =>
          !customer.is_staff &&
          !customer.is_superuser &&
          customer.is_active !== false &&
          !isAffiliate(customer) &&
          !isSeller(customer)
      ),
    [usersList]
  );

  const recentProducts = useMemo(
    () =>
      [...productsList]
        .sort(
          (a, b) =>
            new Date(b.created_at || 0) - new Date(a.created_at || 0)
        )
        .slice(0, 4),
    [productsList]
  );

  const filteredAffiliateMembers = useMemo(() => {
    const query = normalizeSearch(affiliateSearch);

    if (!query) return zpAffiliateMembers;

    return zpAffiliateMembers.filter((affiliate) =>
      matchesSearch(
        [
          affiliate.full_name,
          affiliate.email,
          affiliate.mobile_number,
          affiliate.role,
          affiliate.gender,
          affiliate.source_applicant_id,
        ].join(" "),
        query
      )
    );
  }, [zpAffiliateMembers, affiliateSearch]);

  const closeMobileMenu = (name) => {
    setActive(name);
    setMobileOpen(false);
  };

  const refreshDashboard = async () => {
    await Promise.all([
      loadProducts(),
      loadUsers(),
      loadAffiliates(),
      loadNotifications("all"),
    ]);
  };

  const handleProductSubmitted = async () => {
    await loadProducts();
    setActive("Products");
  };

  // ADMIN SEARCH
  const searchResults = useMemo(() => {
    const query = normalizeSearch(searchQuery);

    if (!query) return [];

    const results = [];

    const addResult = (title, description, section, icon, keywords = []) => {
      const searchable = [title, description, section, ...keywords].join(" ");

      if (matchesSearch(searchable, query)) {
        const alreadyExists = results.some(
          (item) => item.title === title && item.value === section
        );

        if (!alreadyExists) {
          results.push({
            title,
            description,
            type: "section",
            value: section,
            icon,
          });
        }
      }
    };

    const zayloWebsiteTerms = [
      "zaylo",
      "zaylo website",
      "zaylo e-commerce",
      "zaylo ecommerce",
      "zaylo e commerce",
      "zaylo online shopping",
      "e-commerce website",
      "ecommerce website",
      "online shopping website",
      "shopping website",
      "zaylo store",
      "zaylo online store",
    ];

    const isZayloSearch = zayloWebsiteTerms.some(
      (term) =>
        term === query ||
        (query.length >= 3 &&
          (term.includes(query) || query.includes(term)))
    );

    // ZAYLO WEBSITE SEARCH RESULT WITH LOGO
    if (isZayloSearch) {
      results.push({
        title: "Admin Dashboard",
        description: "ZAYLO E-Commerce Website – Administration Dashboard",
        type: "section",
        value: "Dashboard",
        icon: "/logoecommerce1.png",
        isLogo: true,
      });
    }

    addResult(
      "Admin Dashboard",
      "Main dashboard and store overview",
      "Dashboard",
      LayoutDashboard,
      [
        "admin",
        "overview",
        "total products",
        "categories",
        "total users",
        "registered accounts",
        "out of stock",
        "sellers",
        "affiliates",
        "recent products",
        "store activity",
        "store health",
        "refresh dashboard",
        "sales",
        "revenue",
        "pending requests",
        "inventory status",
        "quick actions",
      ]
    );

    addResult(
      "Product Details",
      "Add and manage product information",
      "Product Details",
      Plus,
      [
        "add product",
        "create product",
        "new product",
        "product name",
        "selling price",
        "description",
        "brand",
        "product image",
        "upload image",
        "stock quantity",
        "availability",
        "product category",
        "subcategory",
        "product specifications",
        "save product",
        "submit product",
      ]
    );

    addResult(
      "Products",
      "View and manage all store products",
      "Products",
      Boxes,
      [
        "all products",
        "product list",
        "manage products",
        "edit product",
        "delete product",
        "update product",
        "inventory",
        "customer products",
      ]
    );

    addResult(
      "Requests",
      "View product submissions and activity",
      "Requests",
      ClipboardList,
      [
        "product activity",
        "product requests",
        "submissions",
        "product submissions",
        "pending requests",
        "approval",
      ]
    );

    addResult(
      "Categories",
      "View all store product categories",
      "Categories",
      Tags,
      [
        "all categories",
        "store categories",
        "product categories",
        "category list",
        "category management",
        "browse categories",
      ]
    );

    addResult(
      "Affiliaters",
      "View registered affiliate member accounts",
      "Affiliaters",
      Handshake,
      [
        "affiliater",
        "affiliaters",
        "affiliate",
        "affiliates",
        "affiliate users",
        "affiliate accounts",
        "affiliate marketers",
        "affiliate members",
        "sync affiliates",
      ]
    );

    addResult(
      "Notifications",
      "View alerts and send announcements to users",
      "Notifications",
      Bell,
      [
        "notification",
        "notifications",
        "alerts",
        "unread",
        "read",
        "announcements",
        "send announcement",
        "customer message",
        "registration alert",
        "announcement history",
        "sent announcements",
      ]
    );

    addResult(
      "Image Chat",
      "Send and receive private messages and images",
      "Image Chat",
      MessageSquare,
      ["chat", "messages", "private chat", "send image", "receive image"]
    );

    addResult(
      "Customer Enquiries",
      "View customer messages and respond to enquiries",
      "Customer Enquiries",
      MessageSquareText,
      [
        "customer enquiry",
        "customer enquiries",
        "customer message",
        "help",
        "support",
        "admin reply",
        "save reply",
        "pending enquiries",
        "resolved enquiries",
      ]
    );

    addResult(
      "Profile",
      "View administrator account information",
      "Profile",
      UserRound,
      [
        "administrator profile",
        "admin profile",
        "admin name",
        "admin email",
        "access level",
        "account details",
        "personal details",
      ]
    );

    usersList.forEach((customer) => {
      const customerName = getCustomerName(customer);
      const email = customer.email || "";
      const phone =
        customer.phone ||
        customer.phone_number ||
        customer.mobile ||
        customer.mobile_number ||
        "";

      const searchableText = [
        customerName,
        customer.name,
        customer.full_name,
        customer.first_name,
        customer.last_name,
        customer.username,
        email,
        phone,
        getUserRole(customer),
        customer.id,
      ]
        .filter(Boolean)
        .join(" ");

      if (matchesSearch(searchableText, query)) {
        const descriptionParts = ["Registered user"];

        if (email) descriptionParts.push(email);
        if (phone) descriptionParts.push(phone);

        results.push({
          title: customerName,
          description: descriptionParts.join(" · "),
          type: "user",
          value: "Total Users",
          icon: Users,
          userId: customer.id,
        });
      }
    });

    productsList.forEach((product) => {
      const productName = String(
        product.product_name || product.name || ""
      );
      const category = String(product.category || "");

      const searchableText = [
        productName,
        category,
        product.brand,
        product.description,
        product.id,
        product.stock,
        product.stock_quantity,
        product.selling_price,
        product.present_price,
      ]
        .filter(Boolean)
        .join(" ");

      if (matchesSearch(searchableText, query)) {
        results.push({
          title: productName || "Untitled Product",
          description: `Product · ${category || "Uncategorized"}`,
          type: "section",
          value: "Products",
          icon: Boxes,
        });
      }
    });

    categoriesList.forEach((category) => {
      if (matchesSearch(category, query)) {
        results.push({
          title: category,
          description: "Product category",
          type: "section",
          value: "Categories",
          icon: Tags,
        });
      }
    });

    return results.slice(0, 15);
  }, [searchQuery, productsList, usersList, categoriesList]);

  const handleSearchSelect = (result) => {
    setSearchQuery("");
    setSearchOpen(false);
    setSearchNotice("");
    setMobileOpen(false);
    setActive(result.value);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();

    if (searchResults.length > 0) {
      handleSearchSelect(searchResults[0]);
    } else {
      setSearchNotice("Sorry, this item is not available.");
      setSearchOpen(false);
    }
  };

  const formatNotificationDate = (dateValue) => {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatChatDate = (dateValue) => {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="admin-shell">
      {/* SUCCESS POPUP */}
      {successPopup && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Announcement sent successfully"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#fff",
              color: "#172033",
              borderRadius: "18px",
              padding: "32px",
              width: "100%",
              maxWidth: "420px",
              textAlign: "center",
              boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                width: "58px",
                height: "58px",
                borderRadius: "50%",
                background: "#dcfce7",
                color: "#15803d",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 16px",
              }}
            >
              <Check size={30} />
            </div>

            <h2 style={{ margin: "0 0 10px" }}>Notification Sent!</h2>

            <p style={{ margin: "0 0 22px", lineHeight: 1.6 }}>
              {successPopup}
            </p>

            <button
              type="button"
              onClick={() => setSuccessPopup("")}
              style={{
                border: 0,
                borderRadius: "9px",
                padding: "11px 28px",
                background: "#087f75",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              OK
            </button>
          </div>
        </div>
      )}

      <header className="admin-top">
        <div className="admin-brand">
          <Brand light />
          <span>ADMIN CONSOLE</span>
        </div>

        <div className="admin-search-wrapper">
          <form className="admin-search" onSubmit={handleSearchSubmit}>
            <Search size={18} />

            <input
              type="search"
              placeholder="Search admin dashboard..."
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setSearchOpen(true);
                setSearchNotice("");
              }}
              onFocus={() => setSearchOpen(true)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setSearchOpen(false);
              }}
              aria-label="Search Admin Dashboard"
            />

            {searchQuery && (
              <button
                type="button"
                className="admin-search-clear"
                onClick={() => {
                  setSearchQuery("");
                  setSearchOpen(false);
                  setSearchNotice("");
                }}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}

            <button
              type="submit"
              className="admin-search-submit"
              aria-label="Submit search"
            >
              Search
            </button>
          </form>

          {searchOpen && searchQuery.trim() && (
            <div className="admin-search-results">
              {usersLoading && (
                <div className="admin-search-empty">
                  <span>Loading registered users...</span>
                </div>
              )}

              {searchResults.length > 0 ? (
                searchResults.map((result, index) => {
                  const ResultIcon = result.icon;

                  return (
                    <button
                      type="button"
                      className="admin-search-result"
                      key={`${result.title}-${result.value}-${result.userId || index}`}
                      onClick={() => handleSearchSelect(result)}
                    >
                      <span className="admin-search-result-icon">
                        {result.isLogo ? (
                          <img
                            src={result.icon}
                            alt="ZAYLO Logo"
                            style={{
                              width: "30px",
                              height: "30px",
                              objectFit: "contain",
                              display: "block",
                            }}
                          />
                        ) : (
                          <ResultIcon size={17} />
                        )}
                      </span>

                      <span className="admin-search-result-text">
                        <b>{result.title}</b>
                        <small>{result.description}</small>
                      </span>

                      <ChevronRight size={16} />
                    </button>
                  );
                })
              ) : !usersLoading ? (
                <div className="admin-search-empty">
                  <Search size={20} />
                  <b>No results found</b>
                  <span>This item is not available.</span>
                </div>
              ) : null}
            </div>
          )}

          {searchNotice && (
            <div className="admin-search-notice">{searchNotice}</div>
          )}
        </div>

        <div className="admin-top-right">
          <span className="admin-secure">
            <ShieldCheck size={15} />
            Secure Workspace
          </span>

          <span className="admin-avatar">
            {adminUser.name.charAt(0).toUpperCase()}
          </span>

          <b>{adminUser.name}</b>

          <button
            type="button"
            className="logout-btn light-logout"
            onClick={onLogout}
          >
            <LogOut size={15} />
            Logout
          </button>

          <button
            type="button"
            className="mobile-menu-btn admin-menu-btn"
            onClick={() => setMobileOpen((previous) => !previous)}
            aria-label="Toggle Admin Menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className={`admin-sidebar ${mobileOpen ? "menu-open" : ""}`}>
          <div className="admin-side-title">WORKSPACE</div>

          {nav.map(({ name, icon: Icon }) => (
            <button
              type="button"
              key={name}
              className={active === name ? "admin-link active" : "admin-link"}
              onClick={() => closeMobileMenu(name)}
            >
              <Icon size={18} />
              <span>{name}</span>

              {name === "Notifications" && unreadCount > 0 && (
                <span className="notification-badge">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}

              <ChevronRight size={15} />
            </button>
          ))}

          <div className="admin-side-bottom">
            <span className="admin-live-dot"></span>
            System Operational
          </div>
        </aside>

        <main className="admin-main">
          <div className="admin-heading">
            <div>
              <span className="eyebrow">ZAYLO / ADMINISTRATION</span>
              <h1>{active}</h1>
              <p>Welcome to your ZAYLO administration dashboard.</p>
            </div>

            <div className="admin-heading-actions">
              <button
                type="button"
                className="dashboard-refresh"
                onClick={refreshDashboard}
                disabled={productsLoading || usersLoading}
                title="Refresh Dashboard Data"
              >
                <RefreshCw
                  size={15}
                  className={
                    productsLoading || usersLoading ? "refresh-spinning" : ""
                  }
                />
                Refresh
              </button>

              <div className="date-pill">✦ &nbsp; Store Overview</div>
            </div>
          </div>

          {/* DASHBOARD */}
          {active === "Dashboard" && (
            <>
              <div className="stats-grid">
                <Stat
                  icon={Boxes}
                  label="Total Products"
                  value={
                    productsLoading
                      ? "..."
                      : productsList.length.toLocaleString("en-IN")
                  }
                  change={
                    productsError
                      ? "Unable to load products"
                      : "Products from database"
                  }
                />

                <Stat
                  icon={Tags}
                  label="Categories"
                  value={
                    productsLoading
                      ? "..."
                      : categoriesList.length.toLocaleString("en-IN")
                  }
                  change="Unique product categories"
                />

                <Stat
                  icon={Users}
                  label="Total Users"
                  value={
                    usersLoading
                      ? "..."
                      : usersList.length.toLocaleString("en-IN")
                  }
                  change={
                    usersError ? "Unable to load users" : "Registered accounts"
                  }
                />

                <Stat
                  icon={PackageX}
                  label="Out of Stock"
                  value={
                    productsLoading
                      ? "..."
                      : outOfStockProducts.length.toLocaleString("en-IN")
                  }
                  change="Zero stock products"
                />

                <Stat
                  icon={Handshake}
                  label="ZP-Affiliates"
                  value={
                    affiliateLoading
                      ? "..."
                      : zpAffiliateMembers.length.toLocaleString("en-IN")
                  }
                  change="Members with ZP-Affiliate role"
                />
              </div>

              <div className="admin-panels">
                <section className="admin-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">STORE ACTIVITY</span>
                      <h2>Recent Products</h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActive("Products")}
                    >
                      View All <ArrowRight size={14} />
                    </button>
                  </div>

                  {productsLoading ? (
                    <p className="panel-muted">
                      Loading products from database...
                    </p>
                  ) : productsError ? (
                    <p className="panel-muted">{productsError}</p>
                  ) : recentProducts.length === 0 ? (
                    <p className="panel-muted">No products added yet.</p>
                  ) : (
                    recentProducts.map((product, index) => {
                      const price =
                        product.selling_price ?? product.present_price ?? 0;
                      const outOfStock = isProductOutOfStock(product);

                      return (
                        <div
                          className="request-item"
                          key={product.id || product.product_id || index}
                        >
                          <span className="request-icon">
                            <Boxes size={17} />
                          </span>

                          <div>
                            <b>
                              {product.product_name ||
                                product.name ||
                                "Untitled Product"}
                            </b>
                            <small>
                              {product.category || "Uncategorized"} · ₹
                              {Number(price).toLocaleString("en-IN")}
                            </small>
                          </div>

                          <span
                            className={`status-pill ${
                              outOfStock
                                ? "status-out-stock"
                                : "status-available"
                            }`}
                          >
                            {outOfStock ? "Out of Stock" : "Available"}
                          </span>
                        </div>
                      );
                    })
                  )}
                </section>

                <section className="admin-panel store-health">
                  <span className="eyebrow">STORE HEALTH</span>
                  <h2>Store Overview</h2>
                  <p>
                    Monitor your store performance and product availability.
                  </p>

                  <div className="health-meter">
                    <span></span>
                  </div>

                  <div className="health-foot">
                    <span>Store Status</span>
                    <b>
                      <i></i>Active
                    </b>
                  </div>

                  <div className="health-foot">
                    <span>Out of Stock Products</span>
                    <b>
                      {productsLoading ? "..." : outOfStockProducts.length}
                    </b>
                  </div>

                  <div className="health-foot">
                    <span>ZP-Affiliates</span>
                    <b>{affiliateLoading ? "..." : zpAffiliateMembers.length}</b>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* PRODUCT DETAILS */}
          {active === "Product Details" && (
            <ProductDetailsForm
              user={adminUser}
              creatorRole="admin"
              onSubmitted={handleProductSubmitted}
            />
          )}

          {/* REQUESTS */}
          {active === "Requests" && (
            <AdminProductSubmissions title="Product Activity" />
          )}

          {/* PRODUCTS */}
          {active === "Products" && <CustomerProductsAdmin />}

          {/* CATEGORIES */}
          {active === "Categories" && (
            <section className="admin-panel full-panel">
              <h2>Store Categories</h2>

              {productsLoading ? (
                <p className="panel-muted">Loading categories...</p>
              ) : productsError ? (
                <p className="panel-muted">{productsError}</p>
              ) : categoriesList.length === 0 ? (
                <p className="panel-muted">No categories available.</p>
              ) : (
                <div className="admin-category-list">
                  {categoriesList.map((category, index) => (
                    <div key={category}>
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <b>{category}</b>
                      <small>Active</small>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TOTAL USERS */}
          {active === "Total Users" && (
            <section className="admin-panel full-panel">
              <h2>Registered Users</h2>

              {usersLoading ? (
                <p className="panel-muted">Loading registered users...</p>
              ) : usersError ? (
                <p className="panel-muted">{usersError}</p>
              ) : usersList.length === 0 ? (
                <p className="panel-muted">No registered users found.</p>
              ) : (
                usersList.map((customer) => (
                  <div className="request-item" key={customer.id}>
                    <span className="request-icon">
                      <UserRound size={17} />
                    </span>

                    <div>
                      <b>{getCustomerName(customer)}</b>
                      <small>{customer.email || "No email available"}</small>

                      {(customer.phone ||
                        customer.phone_number ||
                        customer.mobile ||
                        customer.mobile_number) && (
                        <small>
                          Phone:{" "}
                          {customer.phone ||
                            customer.phone_number ||
                            customer.mobile ||
                            customer.mobile_number}
                        </small>
                      )}

                      {customer.gender && (
                        <small>Gender: {customer.gender}</small>
                      )}

                      {customer.address && (
                        <small>Address: {customer.address}</small>
                      )}

                      {customer.location &&
                        customer.location !== customer.address && (
                          <small>Location: {customer.location}</small>
                        )}

                      <small>
                        Role: {getUserRole(customer) || "Customer"}
                      </small>

                      {customer.profile && (
                        <>
                          <small>Profile ID: {customer.profile.id}</small>
                          <small>
                            Profile created:{" "}
                            {new Date(
                              customer.profile.created_at
                            ).toLocaleString("en-IN")}
                          </small>
                          <small>
                            Profile updated:{" "}
                            {new Date(
                              customer.profile.updated_at
                            ).toLocaleString("en-IN")}
                          </small>
                        </>
                      )}
                    </div>

                    <span className="status-pill">
                      {customer.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                ))
              )}
            </section>
          )}

          {/* AFFILIATERS */}
          {active === "Affiliaters" && (
            <section className="admin-panel full-panel affiliate-admin-page">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">AFFILIATE MANAGEMENT</span>
                  <h2>Registered Affiliaters</h2>
                  <p className="panel-muted">
                    View registered affiliate member details and verification
                    information.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={syncAffiliates}
                  disabled={affiliateSyncing}
                >
                  <RefreshCw
                    size={15}
                    className={affiliateSyncing ? "refresh-spinning" : ""}
                  />
                  {affiliateSyncing ? "Syncing..." : "Sync Affiliates"}
                </button>
              </div>

              <div className="affiliate-summary-card">
                <div className="affiliate-summary-icon">
                  <Handshake size={25} />
                </div>

                <div>
                  <span>Total ZP-Affiliates</span>
                  <h2>
                    {affiliateLoading ? "..." : zpAffiliateMembers.length}
                  </h2>
                  <small>Members with ZP-Affiliate role</small>
                </div>
              </div>

              <div className="affiliate-toolbar">
                <Search size={18} />

                <input
                  type="search"
                  placeholder="Search by name, email or mobile number..."
                  value={affiliateSearch}
                  onChange={(event) =>
                    setAffiliateSearch(event.target.value)
                  }
                />

                {affiliateSearch && (
                  <button
                    type="button"
                    onClick={() => setAffiliateSearch("")}
                    aria-label="Clear affiliate search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {affiliateMessage && (
                <div className="notification-alert notification-alert-success">
                  {affiliateMessage}
                </div>
              )}

              {affiliateError && (
                <div className="notification-alert notification-alert-error">
                  {affiliateError}
                </div>
              )}

              {affiliateLoading ? (
                <p className="panel-muted">
                  Loading affiliate members...
                </p>
              ) : zpAffiliateMembers.length === 0 ? (
                <div className="notification-empty">
                  <Handshake size={32} />
                  <h3>No ZP-Affiliate members found</h3>
                  <p>
                    Click Sync Affiliates to fetch registered ZP-Affiliate
                    members.
                  </p>
                </div>
              ) : filteredAffiliateMembers.length === 0 ? (
                <div className="notification-empty">
                  <Search size={28} />
                  <h3>No matching affiliates</h3>
                  <p>Try another name, email or mobile number.</p>
                </div>
              ) : (
                <div className="affiliate-table-wrapper">
                  <table className="affiliate-table">
                    <thead>
                      <tr>
                        <th>Affiliate</th>
                        <th>Role</th>
                        <th>Contact</th>
                        <th>Gender</th>
                        <th>Email Verification</th>
                        <th>Mobile Verification</th>
                        <th>Registered Date</th>
                        <th>WhatsApp</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredAffiliateMembers.map((affiliate) => (
                        <tr key={affiliate.id}>
                          <td>
                            <div className="affiliate-name-cell">
                              <span className="affiliate-avatar">
                                {(affiliate.full_name || "A")
                                  .charAt(0)
                                  .toUpperCase()}
                              </span>

                              <div>
                                <b>{affiliate.full_name || "Unknown"}</b>
                                <small>
                                  ID: {affiliate.source_applicant_id}
                                </small>
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className="affiliate-verified">
                              {affiliate.role || "ZP-Affiliate"}
                            </span>
                          </td>

                          <td>
                            <div className="affiliate-contact-cell">
                              <span>{affiliate.email || "No email"}</span>
                              <small>
                                {affiliate.mobile_number || "No mobile"}
                              </small>
                            </div>
                          </td>

                          <td>{affiliate.gender || "—"}</td>

                          <td>
                            <span
                              className={
                                affiliate.email_verified
                                  ? "affiliate-verified"
                                  : "affiliate-unverified"
                              }
                            >
                              {affiliate.email_verified
                                ? "Verified"
                                : "Not Verified"}
                            </span>
                          </td>

                          <td>
                            <span
                              className={
                                affiliate.mobile_verified
                                  ? "affiliate-verified"
                                  : "affiliate-unverified"
                              }
                            >
                              {affiliate.mobile_verified
                                ? "Verified"
                                : "Not Verified"}
                            </span>
                          </td>

                          <td>
                            {affiliate.source_created_at
                              ? formatNotificationDate(
                                  affiliate.source_created_at
                                )
                              : "—"}
                          </td>

                          <td>
                            {affiliate.whatsapp_link ? (
                              <a
                                href={affiliate.whatsapp_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="affiliate-whatsapp-link"
                              >
                                Open WhatsApp
                                <ArrowRight size={13} />
                              </a>
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="affiliate-table-footer">
                    Showing {filteredAffiliateMembers.length} of{" "}
                    {zpAffiliateMembers.length} ZP-Affiliates
                  </div>
                </div>
              )}
            </section>
          )}

          {/* PRIVATE IMAGE CHAT */}
          {active === "Image Chat" && (
            <section
              className="admin-panel full-panel"
              style={{ padding: "22px" }}
            >
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">PRIVATE COMMUNICATION</span>
                  <h2>Admin and User Chat</h2>
                  <p className="panel-muted">
                    Select a registered user to send and receive messages and
                    images.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    loadUsers();
                    if (selectedChatUser) {
                      loadChatMessages(selectedChatUser.id);
                    }
                  }}
                >
                  <RefreshCw size={15} /> Refresh
                </button>
              </div>

              {usersError && (
                <div className="notification-alert notification-alert-error">
                  {usersError}
                </div>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(220px, 0.75fr) minmax(0, 1.6fr)",
                  gap: "18px",
                  minHeight: "520px",
                }}
                className="admin-chat-layout"
              >
                <div
                  style={{
                    border: "1px solid #e5e7eb",
                    borderRadius: "12px",
                    overflow: "hidden",
                    background: "#fff",
                  }}
                >
                  <div
                    style={{
                      padding: "16px",
                      borderBottom: "1px solid #e5e7eb",
                      fontWeight: 700,
                    }}
                  >
                    Registered Users ({usersList.length})
                  </div>

                  <div style={{ maxHeight: "460px", overflowY: "auto" }}>
                    {usersLoading ? (
                      <p style={{ padding: "16px" }}>Loading users...</p>
                    ) : usersList.filter(
                        (customer) =>
                          !customer.is_staff &&
                          !customer.is_superuser
                      ).length === 0 ? (
                      <p style={{ padding: "16px", color: "#64748b" }}>
                        No registered users found.
                      </p>
                    ) : (
                      usersList
                        .filter(
                          (customer) =>
                            !customer.is_staff &&
                            !customer.is_superuser
                        )
                        .map((customer) => {
                          const isSelected =
                            selectedChatUser?.id === customer.id;

                          return (
                            <button
                              type="button"
                              key={customer.id}
                              onClick={() => openChat(customer)}
                              style={{
                                width: "100%",
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                padding: "14px",
                                textAlign: "left",
                                border: 0,
                                borderBottom: "1px solid #f1f5f9",
                                background: isSelected ? "#ecfdf5" : "#fff",
                                cursor: "pointer",
                              }}
                            >
                              <span
                                style={{
                                  width: "40px",
                                  height: "40px",
                                  flexShrink: 0,
                                  borderRadius: "50%",
                                  display: "grid",
                                  placeItems: "center",
                                  background: "#d1fae5",
                                  color: "#047857",
                                  fontWeight: 800,
                                }}
                              >
                                {getCustomerName(customer)
                                  .charAt(0)
                                  .toUpperCase()}
                              </span>

                              <span
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  minWidth: 0,
                                  gap: "4px",
                                }}
                              >
                                <b
                                  style={{
                                    color: "#172033",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  {getCustomerName(customer)}
                                </b>
                                <small
                                  style={{
                                    color: "#64748b",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                  }}
                                >
                                  {customer.email || customer.username || "User"}
                                </small>
                              </span>
                            </button>
                          );
                        })
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    minWidth: 0,
                    border: "1px solid #e5e7eb",
                    borderRadius: "12px",
                    overflow: "hidden",
                    background: "#f8fafc",
                  }}
                >
                  {selectedChatUser ? (
                    <>
                      <div
                        style={{
                          padding: "14px 18px",
                          background: "#fff",
                          borderBottom: "1px solid #e5e7eb",
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <span
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "50%",
                            display: "grid",
                            placeItems: "center",
                            background: "#d1fae5",
                            color: "#047857",
                            fontWeight: 800,
                          }}
                        >
                          {getCustomerName(selectedChatUser)
                            .charAt(0)
                            .toUpperCase()}
                        </span>

                        <div>
                          <b style={{ color: "#172033" }}>
                            {getCustomerName(selectedChatUser)}
                          </b>
                          <small
                            style={{
                              display: "block",
                              color: "#64748b",
                            }}
                          >
                            Private conversation
                          </small>
                        </div>
                      </div>

                      {chatError && (
                        <div
                          style={{
                            padding: "10px 14px",
                            color: "#b91c1c",
                            background: "#fef2f2",
                            fontSize: "13px",
                          }}
                        >
                          {chatError}
                        </div>
                      )}

                      <div
                        style={{
                          flex: 1,
                          minHeight: "300px",
                          maxHeight: "430px",
                          overflowY: "auto",
                          padding: "18px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        {chatLoading ? (
                          <p style={{ textAlign: "center", color: "#64748b" }}>
                            Loading conversation...
                          </p>
                        ) : chatMessages.length === 0 ? (
                          <div
                            style={{
                              textAlign: "center",
                              margin: "auto",
                              color: "#64748b",
                            }}
                          >
                            <MessageSquare
                              size={34}
                              style={{ marginBottom: "10px" }}
                            />
                            <p>No messages yet.</p>
                            <small>
                              Send a message or image to start chatting.
                            </small>
                          </div>
                        ) : (
                          chatMessages.map((item) => {
                            const isAdminMessage =
                              Number(item.sender_id) !==
                              Number(selectedChatUser.id);

                            return (
                              <div
                                key={item.id}
                                style={{
                                  alignSelf: isAdminMessage
                                    ? "flex-end"
                                    : "flex-start",
                                  maxWidth: "80%",
                                  minWidth: "100px",
                                  padding: "11px 13px",
                                  borderRadius: isAdminMessage
                                    ? "14px 14px 3px 14px"
                                    : "14px 14px 14px 3px",
                                  background: isAdminMessage
                                    ? "#d1fae5"
                                    : "#fff",
                                  color: "#172033",
                                  boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
                                  overflowWrap: "anywhere",
                                }}
                              >
                                {item.message && (
                                  <p
                                    style={{
                                      margin: 0,
                                      whiteSpace: "pre-wrap",
                                    }}
                                  >
                                    {item.message}
                                  </p>
                                )}

                                {item.image && (
                                  <a
                                    href={item.image}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      display: "block",
                                      marginTop: "7px",
                                    }}
                                  >
                                    <img
                                      src={item.image}
                                      alt="Chat attachment"
                                      style={{
                                        display: "block",
                                        maxWidth: "230px",
                                        maxHeight: "220px",
                                        objectFit: "contain",
                                        borderRadius: "8px",
                                      }}
                                    />
                                  </a>
                                )}

                                <small
                                  style={{
                                    display: "block",
                                    marginTop: "7px",
                                    textAlign: "right",
                                    color: "#64748b",
                                    fontSize: "10px",
                                  }}
                                >
                                  {formatChatDate(item.created_at)}
                                  {isAdminMessage ? " · You" : " · User"}
                                </small>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {chatImage && (
                        <div
                          style={{
                            padding: "8px 14px",
                            background: "#fff",
                            borderTop: "1px solid #e5e7eb",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <ImageIcon size={17} />
                          <span
                            style={{
                              fontSize: "13px",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {chatImage.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setChatImage(null);
                              const input =
                                document.getElementById("admin-chat-image");
                              if (input) input.value = "";
                            }}
                            style={{
                              marginLeft: "auto",
                              border: 0,
                              background: "transparent",
                              cursor: "pointer",
                            }}
                            aria-label="Remove selected image"
                          >
                            <X size={17} />
                          </button>
                        </div>
                      )}

                      <form
                        onSubmit={sendChatMessage}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "9px",
                          padding: "12px",
                          background: "#fff",
                          borderTop: "1px solid #e5e7eb",
                        }}
                      >
                        <label
                          htmlFor="admin-chat-image"
                          title="Attach image"
                          style={{
                            display: "grid",
                            placeItems: "center",
                            width: "42px",
                            height: "42px",
                            flexShrink: 0,
                            borderRadius: "9px",
                            background: "#ecfdf5",
                            color: "#047857",
                            cursor: "pointer",
                          }}
                        >
                          <Paperclip size={19} />
                        </label>

                        <input
                          id="admin-chat-image"
                          type="file"
                          accept="image/*"
                          onChange={handleChatImage}
                          style={{ display: "none" }}
                        />

                        <input
                          type="text"
                          value={chatText}
                          onChange={(event) =>
                            setChatText(event.target.value)
                          }
                          placeholder="Type your message..."
                          style={{
                            flex: 1,
                            minWidth: 0,
                            height: "42px",
                            border: "1px solid #dbe2ea",
                            borderRadius: "9px",
                            padding: "0 12px",
                            outline: "none",
                          }}
                        />

                        <button
                          type="submit"
                          disabled={
                            chatSending || (!chatText.trim() && !chatImage)
                          }
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "7px",
                            height: "42px",
                            padding: "0 15px",
                            border: 0,
                            borderRadius: "9px",
                            background: "#087f75",
                            color: "#fff",
                            fontWeight: 700,
                            cursor: chatSending ? "wait" : "pointer",
                            opacity:
                              chatSending || (!chatText.trim() && !chatImage)
                                ? 0.6
                                : 1,
                          }}
                        >
                          <Send size={16} />
                          {chatSending ? "Sending" : "Send"}
                        </button>
                      </form>

                      <small
                        style={{
                          padding: "0 14px 10px",
                          background: "#fff",
                          color: "#64748b",
                        }}
                      >
                        Images up to 5 MB are supported.
                      </small>
                    </>
                  ) : (
                    <div
                      style={{
                        flex: 1,
                        display: "grid",
                        placeItems: "center",
                        padding: "25px",
                        textAlign: "center",
                        color: "#64748b",
                      }}
                    >
                      <div>
                        <MessageSquare
                          size={45}
                          style={{ marginBottom: "12px" }}
                        />
                        <h3 style={{ color: "#172033" }}>
                          Select a user to start chatting
                        </h3>
                        <p>
                          Choose a registered user from the list to send and
                          receive messages and images.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* CUSTOMER ENQUIRIES */}
          {(active === "Customer Enquiries" ||
            active === "Customer Enquiry") && (
            <section className="admin-panel full-panel customer-enquiries-page">
              <div className="panel-heading enquiry-page-heading">
                <div>
                  <span className="eyebrow">CUSTOMER SUPPORT</span>
                  <h2>Customer Enquiries</h2>
                  <p className="panel-muted">
                    View and respond to enquiries submitted through the Help
                    Center.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={loadCustomerEnquiries}
                  disabled={enquiriesLoading}
                >
                  <RefreshCw
                    size={15}
                    className={enquiriesLoading ? "refresh-spinning" : ""}
                  />
                  Refresh
                </button>
              </div>

              {enquiriesError && (
                <div className="notification-alert notification-alert-error">
                  {enquiriesError}
                </div>
              )}

              {enquiriesMessage && (
                <div className="notification-alert notification-alert-success">
                  {enquiriesMessage}
                </div>
              )}

              <div className="enquiry-summary-grid">
                <div className="enquiry-summary-card total">
                  <div className="enquiry-summary-icon">
                    <MessageSquareText size={21} />
                  </div>
                  <span>Total Enquiries</span>
                  <h2>{customerEnquiries.length}</h2>
                  <p>All customer enquiries</p>
                </div>

                <div className="enquiry-summary-card pending">
                  <div className="enquiry-summary-icon">
                    <BellRing size={21} />
                  </div>
                  <span>Pending</span>
                  <h2>
                    {
                      customerEnquiries.filter(
                        (item) =>
                          String(item.status || "pending").toLowerCase() ===
                          "pending"
                      ).length
                    }
                  </h2>
                  <p>Waiting for response</p>
                </div>

                <div className="enquiry-summary-card resolved">
                  <div className="enquiry-summary-icon">
                    <Check size={21} />
                  </div>
                  <span>Resolved</span>
                  <h2>
                    {
                      customerEnquiries.filter(
                        (item) =>
                          String(item.status || "").toLowerCase() ===
                          "resolved"
                      ).length
                    }
                  </h2>
                  <p>Successfully resolved</p>
                </div>
              </div>

              <div className="enquiry-toolbar">
                <input
                  type="search"
                  placeholder="Search customer, email or subject..."
                  value={enquirySearch}
                  onChange={(event) => {
                    setEnquirySearch(event.target.value);
                    setEnquiriesPage(1);
                  }}
                />

                <select
                  value={enquiryStatusFilter}
                  onChange={(event) => {
                    setEnquiryStatusFilter(event.target.value);
                    setEnquiriesPage(1);
                  }}
                >
                  <option value="all">All Enquiries</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              {enquiriesLoading ? (
                <p className="panel-muted">Loading customer enquiries...</p>
              ) : (
                <>
                  {(() => {
                    const filteredEnquiries = customerEnquiries.filter(
                      (item) => {
                        const searchText = [
                          item.customer_name,
                          item.customer_email,
                          item.subject,
                          item.message,
                          item.enquiry_type,
                        ]
                          .join(" ")
                          .toLowerCase();

                        const matchesQuery = searchText.includes(
                          enquirySearch.toLowerCase().trim()
                        );

                        const matchesStatus =
                          enquiryStatusFilter === "all" ||
                          String(item.status || "pending").toLowerCase() ===
                            enquiryStatusFilter;

                        return matchesQuery && matchesStatus;
                      }
                    );

                    const pageSize = 6;
                    const totalPages = Math.max(
                      1,
                      Math.ceil(filteredEnquiries.length / pageSize)
                    );

                    const currentPage = Math.min(enquiriesPage, totalPages);

                    const paginatedEnquiries = filteredEnquiries.slice(
                      (currentPage - 1) * pageSize,
                      currentPage * pageSize
                    );

                    return (
                      <>
                        <div className="enquiry-count">
                          <span>
                            <strong>{filteredEnquiries.length}</strong>{" "}
                            enquiries found
                          </span>
                          <span>
                            Total: <strong>{customerEnquiries.length}</strong>
                          </span>
                        </div>

                        {filteredEnquiries.length === 0 ? (
                          <div className="notification-empty">
                            <MessageSquareText size={30} />
                            <h3>No customer enquiries found</h3>
                            <p>Customer messages will appear here.</p>
                          </div>
                        ) : (
                          <div className="customer-enquiry-list">
                            {paginatedEnquiries.map((item) => {
                              const customerName =
                                item.customer_name || "Customer";
                              const status = String(
                                item.status || "pending"
                              ).toLowerCase();

                              const statusLabel =
                                {
                                  pending: "Pending",
                                  in_progress: "In Progress",
                                  resolved: "Resolved",
                                  rejected: "Rejected",
                                }[status] ||
                                item.status ||
                                "Pending";

                              return (
                                <article
                                  className="customer-enquiry-card"
                                  key={item.id}
                                >
                                  <div className="enquiry-card-header">
                                    <div className="enquiry-customer-info">
                                      <div className="enquiry-customer-avatar">
                                        {customerName.charAt(0).toUpperCase()}
                                      </div>

                                      <div className="enquiry-customer-details">
                                        <h3>{customerName}</h3>
                                        <p>
                                          {item.customer_email ||
                                            "No email available"}
                                        </p>
                                      </div>
                                    </div>

                                    <span className={`enquiry-status ${status}`}>
                                      {statusLabel}
                                    </span>
                                  </div>

                                  <div className="enquiry-details">
                                    <div className="enquiry-detail-item">
                                      <span>ENQUIRY TYPE</span>
                                      <strong>
                                        {item.enquiry_type || "General Enquiry"}
                                      </strong>
                                    </div>

                                    <div className="enquiry-detail-item">
                                      <span>SUBJECT</span>
                                      <strong>
                                        {item.subject || "Customer Enquiry"}
                                      </strong>
                                    </div>

                                    <div className="enquiry-detail-item">
                                      <span>SUBMITTED DATE</span>
                                      <strong>
                                        {formatNotificationDate(item.created_at)}
                                      </strong>
                                    </div>
                                  </div>

                                  <div className="enquiry-message">
                                    <strong>CUSTOMER MESSAGE</strong>
                                    <p>
                                      {expandedMessageId === item.id
                                        ? item.message
                                        : `${String(item.message || "").slice(
                                            0,
                                            220
                                          )}${
                                            String(item.message || "").length >
                                            220
                                              ? "..."
                                              : ""
                                          }`}
                                    </p>

                                    {String(item.message || "").length >
                                      220 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedMessageId(
                                            expandedMessageId === item.id
                                              ? null
                                              : item.id
                                          )
                                        }
                                      >
                                        {expandedMessageId === item.id
                                          ? "Show Less"
                                          : "Read More"}
                                      </button>
                                    )}
                                  </div>

                                  <div className="enquiry-reply-area">
                                    <div className="enquiry-control-group">
                                      <label htmlFor={`status-${item.id}`}>
                                        Update Status
                                      </label>

                                      <select
                                        id={`status-${item.id}`}
                                        value={status}
                                        onChange={(event) =>
                                          updateCustomerEnquiry(item.id, {
                                            status: event.target.value,
                                          })
                                        }
                                        disabled={enquiryUpdating === item.id}
                                      >
                                        <option value="pending">Pending</option>
                                        <option value="in_progress">
                                          In Progress
                                        </option>
                                        <option value="resolved">
                                          Resolved
                                        </option>
                                        <option value="rejected">
                                          Rejected
                                        </option>
                                      </select>
                                    </div>

                                    <div className="enquiry-control-group">
                                      <label htmlFor={`reply-${item.id}`}>
                                        Admin Reply
                                      </label>

                                      <textarea
                                        id={`reply-${item.id}`}
                                        rows={3}
                                        placeholder="Write your reply to the customer..."
                                        value={enquiryReplies[item.id] ?? ""}
                                        onChange={(event) =>
                                          setEnquiryReplies((previous) => ({
                                            ...previous,
                                            [item.id]: event.target.value,
                                          }))
                                        }
                                      />
                                    </div>

                                    <div className="enquiry-actions">
                                      <button
                                        type="button"
                                        disabled={
                                          enquiryUpdating === item.id ||
                                          !(enquiryReplies[item.id] || "").trim()
                                        }
                                        onClick={() =>
                                          updateCustomerEnquiry(item.id, {
                                            admin_reply:
                                              enquiryReplies[item.id].trim(),
                                          })
                                        }
                                      >
                                        <Send size={15} />
                                        {enquiryUpdating === item.id
                                          ? "Saving..."
                                          : "Save Reply"}
                                      </button>
                                    </div>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        )}

                        {totalPages > 1 && (
                          <div className="enquiry-pagination">
                            <button
                              type="button"
                              disabled={currentPage === 1}
                              onClick={() =>
                                setEnquiriesPage(currentPage - 1)
                              }
                            >
                              Previous
                            </button>

                            <span>
                              Page {currentPage} of {totalPages}
                            </span>

                            <button
                              type="button"
                              disabled={currentPage === totalPages}
                              onClick={() =>
                                setEnquiriesPage(currentPage + 1)
                              }
                            >
                              Next
                            </button>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </>
              )}
            </section>
          )}

          {/* NOTIFICATIONS */}
          {active === "Notifications" && (
            <div className="notifications-page">
              <section className="notification-summary">
                <div className="notification-summary-icon">
                  <BellRing size={25} />
                </div>

                <div>
                  <span className="eyebrow">ADMIN INBOX</span>
                  <h2>Notifications Center</h2>
                  <p>
                    View customer activity alerts and send announcements to
                    your customers and affiliates.
                  </p>
                </div>

                <div className="notification-unread-summary">
                  <strong>{unreadCount}</strong>
                  <span>Unread</span>
                </div>
              </section>

              {notificationError && (
                <div className="notification-alert notification-alert-error">
                  {notificationError}
                </div>
              )}

              {notificationMessage && (
                <div className="notification-alert notification-alert-success">
                  {notificationMessage}
                </div>
              )}

              {/* SEND ANNOUNCEMENT */}
              <section className="admin-panel announcement-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">CUSTOMER COMMUNICATION</span>
                    <h2>Send an Announcement</h2>
                  </div>

                  <span className="announcement-heading-icon">
                    <Mail size={20} />
                  </span>
                </div>

                <form className="announcement-form" onSubmit={sendAnnouncement}>
                  <label htmlFor="announcement-title">
                    Announcement Title
                  </label>

                  <input
                    id="announcement-title"
                    type="text"
                    placeholder="Enter announcement title"
                    value={announcementTitle}
                    onChange={(event) =>
                      setAnnouncementTitle(event.target.value)
                    }
                    maxLength={200}
                    required
                  />

                  <label htmlFor="announcement-message">Message</label>

                  <textarea
                    id="announcement-message"
                    placeholder="Write your announcement..."
                    value={announcementText}
                    onChange={(event) =>
                      setAnnouncementText(event.target.value)
                    }
                    rows={4}
                    required
                  />

                  <label htmlFor="announcement-recipient">Send To</label>

                  <select
                    id="announcement-recipient"
                    value={announcementRecipient}
                    onChange={(event) =>
                      setAnnouncementRecipient(event.target.value)
                    }
                  >
                    <option value="all">
                      All Active Users (Customers and ZP-Affiliates)
                    </option>

                    <option value="customers">
                      All Customers ({customersList.length})
                    </option>

                    <option value="affiliates">
                      All ZP-Affiliates ({zpAffiliateMembers.length})
                    </option>

                    {customersList.length > 0 && (
                      <optgroup label="Customers">
                        {customersList.map((customer) => (
                          <option
                            key={`user-${customer.id}`}
                            value={`user:${customer.id}`}
                          >
                            {getCustomerName(customer)}
                            {customer.email ? ` (${customer.email})` : ""}
                          </option>
                        ))}
                      </optgroup>
                    )}

                    {zpAffiliateMembers.length > 0 && (
                      <optgroup label="ZP-Affiliates">
                        {zpAffiliateMembers.map((affiliate) => (
                          <option
                            key={`affiliate-${affiliate.id}`}
                            value={`affiliate:${affiliate.id}`}
                          >
                            {affiliate.full_name || "ZP-Affiliate"}
                            {affiliate.email ? ` (${affiliate.email})` : ""}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>

                  <label htmlFor="announcement-image">
                    Attach Image (Optional)
                  </label>

                  <div className="announcement-image-upload">
                    <label htmlFor="announcement-image">Upload Image</label>

                    <input
                      id="announcement-image"
                      type="file"
                      accept="image/*"
                      onChange={handleAnnouncementImage}
                    />

                    {announcementImage && (
                      <div className="announcement-image-selected">
                        <ImageIcon size={16} />
                        <span>{announcementImage.name}</span>

                        <button
                          type="button"
                          onClick={() => {
                            setAnnouncementImage(null);
                            const input = document.getElementById(
                              "announcement-image"
                            );
                            if (input) input.value = "";
                          }}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    )}

                    <small>
                      Image formats supported. Maximum size: 5 MB.
                    </small>
                  </div>

                  <div className="announcement-form-footer">
                    <small>
                      {announcementRecipient === "all"
                        ? `The announcement will be sent to ${customersList.length} active customer(s) and ${zpAffiliateMembers.length} ZP-Affiliate(s).`
                        : announcementRecipient === "customers"
                          ? `The announcement will be sent only to ${customersList.length} active customer(s).`
                          : announcementRecipient === "affiliates"
                            ? `The announcement will be sent only to ${zpAffiliateMembers.length} ZP-Affiliate(s).`
                            : announcementRecipient.startsWith("affiliate:")
                              ? "The announcement will be sent to the selected ZP-Affiliate."
                              : "The announcement will be sent to the selected customer."}
                    </small>

                    <button
                      type="submit"
                      className="announcement-send-btn"
                      disabled={sendingAnnouncement}
                    >
                      <Send size={16} />
                      {sendingAnnouncement
                        ? "Sending..."
                        : "Send Announcement"}
                    </button>
                  </div>
                </form>
              </section>

              {/* NOTIFICATION INBOX */}
              <section className="admin-panel notification-inbox-panel">
                <div className="panel-heading notification-inbox-heading">
                  <div>
                    <span className="eyebrow">ACTIVITY CENTER</span>
                    <h2>Admin Notifications</h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => loadNotifications(notificationFilter)}
                    disabled={notificationLoading}
                  >
                    <RefreshCw
                      size={14}
                      className={
                        notificationLoading ? "refresh-spinning" : ""
                      }
                    />
                    Refresh
                  </button>
                </div>

                <div className="notification-filters">
                  {[
                    { value: "all", label: "All" },
                    { value: "unread", label: "Unread" },
                    { value: "read", label: "Read" },
                  ].map((filter) => (
                    <button
                      type="button"
                      key={filter.value}
                      className={
                        notificationFilter === filter.value
                          ? "notification-filter active"
                          : "notification-filter"
                      }
                      onClick={() => setNotificationFilter(filter.value)}
                    >
                      {filter.label}

                      {filter.value === "unread" && unreadCount > 0 && (
                        <span>{unreadCount}</span>
                      )}
                    </button>
                  ))}
                </div>

                {notificationLoading ? (
                  <div className="notification-empty">
                    <RefreshCw size={22} className="refresh-spinning" />
                    <p>Loading notifications...</p>
                  </div>
                ) : notificationError && notifications.length === 0 ? (
                  <div className="notification-empty">
                    <Bell size={25} />
                    <p>Notifications could not be loaded.</p>
                    <small>Check your connection and try refreshing.</small>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="notification-empty">
                    <Bell size={28} />
                    <h3>No notifications found</h3>
                    <p>
                      {notificationFilter === "unread"
                        ? "You have no unread notifications."
                        : notificationFilter === "read"
                          ? "You have no read notifications."
                          : "New customer registrations and store alerts will appear here."}
                    </p>
                  </div>
                ) : (
                  <div className="notification-list">
                    {notifications.map((item) => (
                      <article
                        className={`notification-item ${
                          item.is_read ? "is-read" : "is-unread"
                        }`}
                        key={item.id}
                      >
                        <div className="notification-item-icon">
                          {item.type === "account" ? (
                            <UserRound size={19} />
                          ) : item.type === "announcement" ? (
                            <Mail size={19} />
                          ) : (
                            <Bell size={19} />
                          )}
                        </div>

                        <div className="notification-item-content">
                          <div className="notification-item-top">
                            <h3>{item.title}</h3>

                            {!item.is_read && (
                              <span className="notification-new-label">
                                New
                              </span>
                            )}
                          </div>

                          <p>{item.message}</p>

                          {item.image && (
                            <a
                              href={item.image}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="notification-image-link"
                            >
                              <img
                                src={item.image}
                                alt="Notification attachment"
                                style={{
                                  maxWidth: "180px",
                                  maxHeight: "140px",
                                  objectFit: "cover",
                                  borderRadius: "8px",
                                  marginTop: "10px",
                                }}
                              />
                            </a>
                          )}

                          <div className="notification-item-meta">
                            <span>
                              {String(item.type || "system").replace(
                                /^./,
                                (letter) => letter.toUpperCase()
                              )}
                            </span>

                            <span>•</span>

                            <span>
                              {formatNotificationDate(item.created_at)}
                            </span>
                          </div>
                        </div>

                        <div className="notification-item-actions">
                          <button
                            type="button"
                            className="notification-action-btn"
                            onClick={() =>
                              updateNotification(item.id, !item.is_read)
                            }
                            title={
                              item.is_read
                                ? "Mark as unread"
                                : "Mark as read"
                            }
                            aria-label={
                              item.is_read
                                ? "Mark as unread"
                                : "Mark as read"
                            }
                          >
                            <Check size={16} />
                            <span>{item.is_read ? "Unread" : "Read"}</span>
                          </button>

                          <button
                            type="button"
                            className="notification-action-btn delete"
                            onClick={() => deleteNotification(item.id)}
                            title="Delete notification"
                            aria-label="Delete notification"
                          >
                            <Trash2 size={16} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <div className="sent-history-button-wrapper">
                <button
                  type="button"
                  className="sent-history-navigation-btn"
                  onClick={() => navigate("/admin/notifications/history")}
                >
                  <Megaphone size={17} />
                  Sent Announcement History
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ORDERS & SHIPMENTS */}
          {active === "Orders & Shipments" && <AdminOrdersPanel />}

          {/* PROFILE */}
          {active === "Profile" && (
            <section className="admin-panel full-panel">
              <h2>Administrator Profile</h2>

              <div className="profile-panel">
                <div>
                  <small>Administrator</small>
                  <b>{adminUser.name}</b>
                </div>

                <div>
                  <small>Email</small>
                  <b>{adminUser.email}</b>
                </div>

                <div>
                  <small>Access Level</small>
                  <b>Store Administrator</b>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      <style>{`
        @media (max-width: 760px) {
          .admin-chat-layout {
            grid-template-columns: 1fr !important;
          }

          .sent-history-button-container {
            justify-content: stretch !important;
          }

          .sent-history-button-container button {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}

export default AdminDashboard;