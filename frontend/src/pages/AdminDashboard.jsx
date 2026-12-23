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
  Package,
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
  CheckCircle2,
  LockKeyhole,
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

const getCustomerProfileImage = (customer) =>
  customer.profile_image ||
  customer.profile?.profile_image ||
  customer.user_profile?.profile_image ||
  "";
  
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
  const [usersPage, setUsersPage] = useState(1);
  const USERS_PER_PAGE = 6;

  const [productsLoading, setProductsLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);

  const [productsError, setProductsError] = useState("");
  const [usersError, setUsersError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchNotice, setSearchNotice] = useState("");
  const [selectedProductCategory, setSelectedProductCategory] = useState("All");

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
  const [notificationPage, setNotificationPage] = useState(1);
  const NOTIFICATIONS_PER_PAGE = 4;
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
    { name: "Registered Users", icon: Users },
    { name: "Affiliaters", icon: Handshake },
    { name: "Customer Enquiries", icon: MessageSquareText },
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
  const categoriesList = [
    "Fashion",
    "Footwear",
    "Accessories",
    "Electronics",
    "Other Products",
  ];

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
        "registered users",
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
          value: "Registered Users",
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

  const categoryChartData = [
  {
    name: "Fashion",
    icon: "👗",
    color: "#C99D43",
    count: productsList.filter(p =>
      /fashion|clothing|apparel/i.test(p.category || "")
    ).length,
  },
  {
    name: "Footwear",
    icon: "👟",
    color: "#8975B5",
    count: productsList.filter(p =>
      /footwear|shoe|shoes|sandal|slipper/i.test(p.category || "")
    ).length,
  },
  {
    name: "Accessories",
    icon: "👜",
    color: "#668F73",
    count: productsList.filter(p =>
      /accessor/i.test(p.category || "")
    ).length,
  },
  {
    name: "Electronics",
    icon: "💻",
    color: "#E2C477",
    count: productsList.filter(p =>
      /electronic|mobile|gadget/i.test(p.category || "")
    ).length,
  },
  {
    name: "Other Products",
    icon: "📦",
    color: "#91AD98",
    count: productsList.filter(p =>
      !/fashion|clothing|apparel|footwear|shoe|shoes|sandal|slipper|accessor|electronic|mobile|gadget/i.test(p.category || "")
    ).length,
  },
];

const totalCategoryProducts = categoryChartData.reduce(
  (total, category) => total + category.count,
  0
);

let currentAngle = 0;

const categoryChartSegments = categoryChartData.map((category) => {
  const angle = totalCategoryProducts
    ? (category.count / totalCategoryProducts) * 360
    : 0;

  const midpoint = -90 + currentAngle + angle / 2;

  const segment = {
    ...category,
    start: currentAngle,
    end: currentAngle + angle,
    share: angle,
    left: 50 + Math.cos(midpoint * Math.PI / 180) * 30,
    top: 50 + Math.sin(midpoint * Math.PI / 180) * 30,
  };

  currentAngle += angle;
  return segment;
});

const categoryChartBackground = totalCategoryProducts
  ? `conic-gradient(from -90deg, ${categoryChartSegments
      .map(category => {
        const gap = 2.5;
        const middle = (category.start + category.end) / 2;
        const start = category.start + gap / 2;
        const end = category.end - gap / 2;

        return start < end
          ? `${category.color} ${start}deg ${end}deg`
          : `${category.color} ${middle - 0.5}deg ${middle + 0.5}deg`;
      })
      .join(", ")})`
  : "#e5e1d8";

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
          <img
            src="/Zaylo-logo.jpeg"
            alt="ZAYLO"
            className="admin-logo"
          />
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

              <div className="date-pill">
                <Users size={17} />
                &nbsp; Total ZP-Affiliates:{" "}
                {affiliateLoading ? "..." : zpAffiliateMembers.length}
              </div>
            </div>
          </div>

          {/* DASHBOARD */}
          {active === "Dashboard" && (
            <div className="admin-dashboard-content">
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
                  label="Registered Users"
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
                <section className="admin-panel recent-products-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="eyebrow">STORE ACTIVITY</span>
                      <h2>Product Categories</h2>
                    </div>
                  </div>

                  <div className="category-overview-layout">

                    {/* LEFT - CIRCULAR CATEGORY CHART */}
                    <div className="recent-products-wheel">
                    {[
                      {
                        name: "Fashion",
                        icon: "👗",
                        count: productsList.filter(p =>
                          /fashion|clothing|apparel/i.test(p.category || "")
                        ).length
                      },
                      {
                        name: "Footwear",
                        icon: "👟",
                        count: productsList.filter(p =>
                          /footwear|shoe|shoes|sandal|slipper/i.test(p.category || "")
                        ).length
                      },
                      {
                        name: "Accessories",
                        icon: "👜",
                        count: productsList.filter(p =>
                          /accessor/i.test(p.category || "")
                        ).length
                      },
                      {
                        name: "Electronics",
                        icon: "💻",
                        count: productsList.filter(p =>
                          /electronic|mobile|gadget/i.test(p.category || "")
                        ).length
                      },
                      {
                        name: "Other Products",
                        icon: "📦",
                        count: productsList.filter(p =>
                          !/fashion|clothing|apparel|footwear|shoe|shoes|sandal|slipper|accessor|electronic|mobile|gadget/i.test(p.category || "")
                        ).length
                      }
                    ].map((category, index) => (
                      <div
                        className={`recent-product-segment segment-${index + 1}`}
                        key={category.name}
                      >
                        <div className="recent-product-info">
                          <span className="recent-product-icon">
                            {category.icon}
                          </span>
                          <span className="recent-product-count">
                            {category.count}
                          </span>
                        </div>

                        <div className="recent-product-tooltip">
                          <span className="tooltip-label">CATEGORY OVERVIEW</span>
                          <strong>{category.name}</strong>
                          <div className="tooltip-product-count">
                            <span>Total Products</span>
                            <b>{category.count}</b>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                    {/* RIGHT - CATEGORY LIST */}
                    <div className="category-overview-list">
                      {[
                        {
                          name: "Fashion",
                          icon: "👗",
                          count: productsList.filter(p =>
                            /fashion|clothing|apparel/i.test(p.category || "")
                          ).length
                        },
                        {
                          name: "Footwear",
                          icon: "👟",
                          count: productsList.filter(p =>
                            /footwear|shoe|shoes|sandal|slipper/i.test(p.category || "")
                          ).length
                        },
                        {
                          name: "Accessories",
                          icon: "👜",
                          count: productsList.filter(p =>
                            /accessor/i.test(p.category || "")
                          ).length
                        },
                        {
                          name: "Electronics",
                          icon: "💻",
                          count: productsList.filter(p =>
                            /electronic|mobile|gadget/i.test(p.category || "")
                          ).length
                        },
                        {
                          name: "Other Products",
                          icon: "📦",
                          count: productsList.filter(p =>
                            !/fashion|clothing|apparel|footwear|shoe|shoes|sandal|slipper|accessor|electronic|mobile|gadget/i.test(p.category || "")
                          ).length
                        }
                      ].map(category => (
                        <button
                          type="button"
                          className="category-overview-item"
                          key={category.name}
                          onClick={() => {
                            setSelectedProductCategory(category.name);
                            setActive("Products");
                          }}
                        >
                          <span className="category-overview-icon">
                            {category.icon}
                          </span>

                          <span className="category-overview-details">
                            <strong>{category.name}</strong>
                            <small>{category.count} Products</small>
                          </span>

                          <span className="category-overview-arrow">
                            <ArrowRight size={19} />
                          </span>
                        </button>
                      ))}
                    </div>

                  </div>
                </section>
                <section className="admin-panel store-health">
                  <div className="store-graph-header">
                    <div>
                      <span className="eyebrow">STORE ANALYTICS</span>
                      <h2>Store Overview</h2>
                      <p>Monitor your store status and key performance indicators.</p>
                    </div>
                    <span className="store-status-badge">
                      <i></i> Active
                    </span>
                  </div>

                  <div className="store-graph">
                    <div className="graph-y-labels">
                      <span>100%</span>
                      <span>75%</span>
                      <span>50%</span>
                      <span>25%</span>
                      <span>0%</span>
                    </div>

                    <div className="graph-content">
                      <div className="graph-grid">
                        <span></span>
                        <span></span>
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>

                      <svg viewBox="0 0 500 180" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="storeGraphFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#C99D43" stopOpacity="0.30" />
                            <stop offset="100%" stopColor="#C99D43" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>

                        <path
                          d="M0 125 C55 115 65 90 110 100 S175 65 220 78 S290 45 330 60 S410 25 500 35 L500 180 L0 180 Z"
                          fill="url(#storeGraphFill)"
                        />

                        <path
                          d="M0 125 C55 115 65 90 110 100 S175 65 220 78 S290 45 330 60 S410 25 500 35"
                          fill="none"
                          stroke="#C99D43"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                        />

                        {[0, 110, 220, 330, 500].map((x, i) => {
                          const y = [125, 100, 78, 60, 35][i];
                          return (
                            <circle
                              key={x}
                              cx={x}
                              cy={y}
                              r="5"
                              fill="#FFFFFF"
                              stroke="#C99D43"
                              strokeWidth="3"
                            />
                          );
                        })}
                      </svg>

                      <div className="graph-x-labels">
                        <span>Mon</span>
                        <span>Tue</span>
                        <span>Wed</span>
                        <span>Thu</span>
                        <span>Fri</span>
                      </div>
                    </div>
                  </div>

                  <div className="store-graph-stats">
                    <div className="graph-stat gold-stat">
                      <span className="graph-stat-dot"></span>
                      <div>
                        <small>Out of Stock Products</small>
                        <strong>
                          {productsLoading ? "..." : outOfStockProducts.length}
                        </strong>
                      </div>
                    </div>

                    <div className="graph-stat violet-stat">
                      <span className="graph-stat-dot"></span>
                      <div>
                        <small>ZP-Affiliates</small>
                        <strong>
                          {affiliateLoading ? "..." : zpAffiliateMembers.length}
                        </strong>
                      </div>
                    </div>
                  </div>
                </section>

              </div>
            </div>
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
          {active === "Products" && (
            <CustomerProductsAdmin selectedCategory={selectedProductCategory} />
          )}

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

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProductCategory(category);
                          setActive("Products");
                        }}
                        aria-label={`View ${category} products`}
                      >
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  ))}
              </div>
              )}
            </section>
          )}

{/* TOTAL USERS */}
{active === "Registered Users" && (
  <section className="admin-panel full-panel total-users-page">
    <div className="panel-heading">
      <h2>Registered Users</h2>
      <span className="total-users-count">
        Registered Users: {usersList.length}
      </span>
    </div>

    {usersLoading ? (
      <p className="panel-muted">Loading registered users...</p>
    ) : usersError ? (
      <p className="panel-muted">{usersError}</p>
    ) : usersList.length === 0 ? (
      <p className="panel-muted">No registered users found.</p>
    ) : (
      <>
        <div className="total-users-grid">
          {usersList
            .slice(
              (usersPage - 1) * USERS_PER_PAGE,
              usersPage * USERS_PER_PAGE
            )
            .map((customer) => {
              const phone =
                customer.phone ||
                customer.phone_number ||
                customer.mobile ||
                customer.mobile_number ||
                "";

              const profileImage = getCustomerProfileImage(customer);

              return (
                <article className="total-user-card" key={customer.id}>
                  <div className="total-user-card-header">
                    <div className="total-user-avatar-wrapper">
                      {profileImage && (
                        <img
                          src={profileImage}
                          alt={`${getCustomerName(customer)} profile`}
                          className="total-user-avatar total-user-profile-image"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                            const fallback =
                              event.currentTarget.parentElement?.querySelector(
                                ".total-user-avatar-fallback"
                              );

                            if (fallback) {
                              fallback.style.display = "flex";
                            }
                          }}
                        />
                      )}

                      <span
                        className="total-user-avatar total-user-avatar-fallback"
                        style={{
                          display: profileImage ? "none" : "flex",
                        }}
                      >
                        <UserRound size={20} />
                      </span>
                    </div>

                    <span
                      className={`total-user-status ${
                        customer.is_active ? "active" : "inactive"
                      }`}
                    >
                      {customer.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="total-user-info">
                    <h3>{getCustomerName(customer)}</h3>
                    <p>{customer.email || "No email available"}</p>
                  </div>

                  <div className="total-user-details">
                    <div>
                      <span>USER ID</span>
                      <strong>#{customer.id}</strong>
                    </div>

                    <div>
                      <span>PHONE NUMBER</span>
                      <strong>{phone || "Not provided"}</strong>
                    </div>

                    <div>
                      <span>GENDER</span>
                      <strong>{customer.gender || "Not provided"}</strong>
                    </div>

                    <div>
                      <span>ACCOUNT ROLE</span>
                      <strong>
                        {getUserRole(customer) || "Customer"}
                      </strong>
                    </div>

                    <div>
                      <span>ADDRESS</span>
                      <strong>
                        {customer.address || "Not provided"}
                      </strong>
                    </div>

                    {customer.location &&
                      customer.location !== customer.address && (
                        <div>
                          <span>LOCATION</span>
                          <strong>{customer.location}</strong>
                        </div>
                      )}

                    {customer.profile && (
                      <>
                        <div>
                          <span>PROFILE ID</span>
                          <strong>#{customer.profile.id}</strong>
                        </div>

                        {customer.profile.created_at && (
                          <div>
                            <span>PROFILE CREATED</span>
                            <strong>
                              {new Date(
                                customer.profile.created_at
                              ).toLocaleString("en-IN")}
                            </strong>
                          </div>
                        )}

                        {customer.profile.updated_at && (
                          <div>
                            <span>PROFILE UPDATED</span>
                            <strong>
                              {new Date(
                                customer.profile.updated_at
                              ).toLocaleString("en-IN")}
                            </strong>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })}
        </div>

        {Math.ceil(usersList.length / USERS_PER_PAGE) > 1 && (
          <div className="total-users-pagination">
            <button
              type="button"
              disabled={usersPage === 1}
              onClick={() => setUsersPage((page) => page - 1)}
            >
              Previous
            </button>

            <span>
              Page {usersPage} of{" "}
              {Math.ceil(usersList.length / USERS_PER_PAGE)}
            </span>

            <button
              type="button"
              disabled={
                usersPage ===
                Math.ceil(usersList.length / USERS_PER_PAGE)
              }
              onClick={() => setUsersPage((page) => page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </>
    )}
  </section>
)}
          
              {/* AFFILIATERS */}
              {active === "Affiliaters" && (
                <section className="admin-panel full-panel affiliate-admin-page">

                  <div className="affiliate-top-section">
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
                  </div>

                  {affiliateLoading ? (
                    <p className="panel-muted">Loading affiliate members...</p>
                  ) : zpAffiliateMembers.length === 0 ? (
                    <div className="notification-empty">
                      <Handshake size={32} />
                      <h3>No ZP-Affiliate members found</h3>
                      <p>
                        Click Sync Affiliates to fetch registered ZP-Affiliate members.
                      </p>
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
                          {zpAffiliateMembers.map((affiliate) => (
                            <tr key={affiliate.id}>
                              <td>
                                <div className="affiliate-name-cell">
                                  <span className="affiliate-avatar">
                                    {(affiliate.full_name || "A").charAt(0).toUpperCase()}
                                  </span>
                                  <div>
                                    <b>{affiliate.full_name || "Unknown"}</b>
                                    <small>ID: {affiliate.source_applicant_id}</small>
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
                                  <small>{affiliate.mobile_number || "No mobile"}</small>
                                </div>
                              </td>

                              <td>{affiliate.gender || "—"}</td>

                              <td>
                                <span className={
                                  affiliate.email_verified
                                    ? "affiliate-verified"
                                    : "affiliate-unverified"
                                }>
                                  {affiliate.email_verified ? "Verified" : "Not Verified"}
                                </span>
                              </td>

                              <td>
                                <span className={
                                  affiliate.mobile_verified
                                    ? "affiliate-verified"
                                    : "affiliate-unverified"
                                }>
                                  {affiliate.mobile_verified ? "Verified" : "Not Verified"}
                                </span>
                              </td>

                              <td>
                                {affiliate.source_created_at
                                  ? formatNotificationDate(affiliate.source_created_at)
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
                                ) : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="affiliate-table-footer">
                        Showing {zpAffiliateMembers.length} of{" "}
                        {zpAffiliateMembers.length} ZP-Affiliates
                      </div>
                    </div>
                  )}
                </section>
              )}


          {/* CUSTOMER ENQUIRIES */}
          {(active === "Customer Enquiries" ||
            active === "Customer Enquiry") && (
            <section className="admin-panel full-panel customer-enquiries-page">
            <div className="panel-heading enquiry-page-heading"/>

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

                {/* TOTAL ENQUIRIES */}
                <div
                  className={`enquiry-summary-card total ${
                    enquiryStatusFilter === "all" ? "active" : ""
                  }`}
                  onClick={() => {
                    setEnquiryStatusFilter("all");
                    setEnquiriesPage(1);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      setEnquiryStatusFilter("all");
                      setEnquiriesPage(1);
                    }
                  }}
                >
                  <div className="enquiry-summary-icon">
                    <MessageSquareText size={21} />
                  </div>
                  <span>Total Enquiries</span>
                  <h2>{customerEnquiries.length}</h2>
                  <p>All customer enquiries</p>
                </div>

                {/* PENDING */}
                <div
                  className={`enquiry-summary-card pending ${
                    enquiryStatusFilter === "pending" ? "active" : ""
                  }`}
                  onClick={() => {
                    setEnquiryStatusFilter("pending");
                    setEnquiriesPage(1);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      setEnquiryStatusFilter("pending");
                      setEnquiriesPage(1);
                    }
                  }}
                >
                  <div className="enquiry-summary-icon">
                    <BellRing size={21} />
                  </div>
                  <span>Pending</span>
                  <h2>
                    {customerEnquiries.filter(
                      (item) =>
                        String(item.status || "pending").toLowerCase() === "pending"
                    ).length}
                  </h2>
                  <p>Waiting for response</p>
                </div>

                {/* RESOLVED */}
                <div
                  className={`enquiry-summary-card resolved ${
                    enquiryStatusFilter === "resolved" ? "active" : ""
                  }`}
                  onClick={() => {
                    setEnquiryStatusFilter("resolved");
                    setEnquiriesPage(1);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      setEnquiryStatusFilter("resolved");
                      setEnquiriesPage(1);
                    }
                  }}
                >
                  <div className="enquiry-summary-icon">
                    <Check size={21} />
                  </div>
                  <span>Resolved</span>
                  <h2>
                    {customerEnquiries.filter(
                      (item) =>
                        String(item.status || "").toLowerCase() === "resolved"
                    ).length}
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

                    const pageSize = 4;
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
                                      {status !== "resolved" && (
                                        <button
                                          type="button"
                                          disabled={
                                            enquiryUpdating === item.id ||
                                            !(enquiryReplies[item.id] || "").trim()
                                          }
                                          onClick={() =>
                                            updateCustomerEnquiry(item.id, {
                                              admin_reply: enquiryReplies[item.id].trim(),
                                            })
                                          }
                                        >
                                          <Send size={15} />
                                          {enquiryUpdating === item.id
                                            ? "Saving..."
                                            : "Save Reply"}
                                        </button>
                                      )}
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
                
                <form
                  className="announcement-form announcement-compact-form"
                  onSubmit={sendAnnouncement}
                >
                  {/* FIRST ROW - THREE SEPARATE CARDS */}
                  <div className="announcement-compact-row">

                    {/* CARD 1 - ANNOUNCEMENT TITLE */}
                    <div className="announcement-field">
                      <label htmlFor="announcement-title">
                        Announcement Title
                      </label>

                      <input
                        id="announcement-title"
                        type="text"
                        placeholder="Enter announcement title"
                        value={announcementTitle}
                        onChange={(event) => setAnnouncementTitle(event.target.value)}
                        maxLength={200}
                        required
                      />
                    </div>

                    {/* CARD 2 - SEND TO */}
                    <div className="announcement-field">
                      <label htmlFor="announcement-recipient">
                        Send To
                      </label>

                      <select
                        id="announcement-recipient"
                        value={announcementRecipient}
                        onChange={(event) => setAnnouncementRecipient(event.target.value)}
                      >
                        <option value="all">
                          All Active Users (Customers and Affiliates)
                        </option>
                        <option value="customers">All Customers</option>
                        <option value="affiliates">All Affiliates</option>

                        {usersList
                          .filter(
                            (customer) =>
                              !customer.is_staff &&
                              !customer.is_superuser &&
                              customer.is_active !== false
                          )
                          .map((customer) => (
                            <option key={customer.id} value={customer.id}>
                              {getCustomerName(customer)}
                              {customer.email ? ` (${customer.email})` : ""}
                            </option>
                          ))}
                      </select>
                    </div>

                    {/* CARD 3 - CHOOSE FILE */}
                    <div className="announcement-field announcement-image-upload">

                      <input
                        id="announcement-image"
                        type="file"
                        accept="image/*"
                        onChange={handleAnnouncementImage}
                      />

                      <small>(Optional) Maximum image size: 5 MB.</small>
  
                    </div>

                  </div>

                  {/* SECOND ROW - MESSAGE AND SEND ICON */}
                  <div className="announcement-message-row">

                    <div className="announcement-field announcement-message-field">
                      <label htmlFor="announcement-message">
                        Message
                      </label>

                      <textarea
                        id="announcement-message"
                        placeholder="Write your announcement..."
                        value={announcementText}
                        onChange={(event) => setAnnouncementText(event.target.value)}
                        rows={2}
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="announcement-send-icon-btn"
                      disabled={sendingAnnouncement}
                      title={sendingAnnouncement ? "Sending..." : "Send Announcement"}
                      aria-label="Send Announcement"
                    >
                      <Send size={22} />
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
                      onClick={() => {
                        setNotificationFilter(filter.value);
                        
                      }}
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
                  <>
                    <div className="notification-list">
                      {notifications.map((item) => (
                        <article
                          className={`notification-item ${
                            item.is_read ? "is-read" : "is-unread"
                          }`}
                          key={item.id}
                          style={{
                            backgroundColor: "#ffffff",
                            backgroundImage: "none",
                          }}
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
                  </>  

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
            <section className="admin-panel full-panel admin-profile-page">

              <div className="admin-profile-header">
                <div>
                  <span>ACCOUNT MANAGEMENT</span>
                  <h2>Administrator Profile</h2>
                  <p>Manage and view your administrator account information.</p>
                </div>
                
              </div>

              <div className="admin-profile-layout">

                {/* ADMIN IDENTITY CARD */}
                <div className="admin-identity-card">
                  <div className="admin-identity-top">
                    <div className="admin-identity-avatar">
                      {(adminUser.name || "A").charAt(0).toUpperCase()}
                    </div>
                    <span className="admin-verified-badge">
                      <CheckCircle2 size={14} /> Active
                    </span>
                  </div>

                  <h3>{adminUser.name || "Administrator"}</h3>
                  <p>{adminUser.email || "No email available"}</p>

                  <div className="admin-identity-divider" />

                  <div className="admin-identity-role">
                    <ShieldCheck size={19} />
                    <div>
                      <small>ACCOUNT ROLE</small>
                      <strong>Store Administrator</strong>
                    </div>
                  </div>

                  <div className="admin-identity-footer">
                    <span>ADMINISTRATOR ACCOUNT</span>
                    <LockKeyhole size={16} />
                  </div>
                </div>

                {/* ACCOUNT DETAILS */}
                <div className="admin-account-details-card">
                  <div className="admin-card-heading">
                    <div>
                      <span>PERSONAL INFORMATION</span>
                      <h3>Account Details</h3>
                    </div>
                    <UserRound size={21} />
                  </div>

                  <div className="admin-account-detail-row">
                    <div className="admin-detail-icon">
                      <UserRound size={19} />
                    </div>
                    <div>
                      <small>Administrator Name</small>
                      <strong>{adminUser.name || "Not available"}</strong>
                    </div>
                  </div>

                  <div className="admin-account-detail-row">
                    <div className="admin-detail-icon">
                      <Mail size={19} />
                    </div>
                    <div>
                      <small>Email Address</small>
                      <strong>{adminUser.email || "Not available"}</strong>
                    </div>
                  </div>

                  <div className="admin-account-detail-row">
                    <div className="admin-detail-icon">
                      <ShieldCheck size={19} />
                    </div>
                    <div>
                      <small>Permission Level</small>
                      <strong>Store Administrator</strong>
                    </div>
                  </div>

                  <div className="admin-account-detail-row">
                    <div className="admin-detail-icon">
                      <LockKeyhole size={19} />
                    </div>
                    <div>
                      <small>Account Status</small>
                      <strong className="admin-account-status">
                        <span /> Active
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* ADMIN WORKSPACE */}
              <div className="admin-workspace-section">
                <div className="admin-card-heading">
                  <div>
                    <span>ADMIN WORKSPACE</span>
                    <h3>Quick Access</h3>
                  </div>
                </div>

                <div className="admin-workspace-grid">

                  <button
                    type="button"
                    onClick={() => setActive("Products")}
                  >
                    <div className="admin-workspace-icon">
                      <Package size={23} />
                    </div>
                    <div>
                      <strong>Products</strong>
                      <small>Manage store products</small>
                    </div>
                    <ArrowRight size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActive("Orders & Shipments")}
                  >
                    <div className="admin-workspace-icon">
                      <Truck size={23} />
                    </div>
                    <div>
                      <strong>Orders & Shipments</strong>
                      <small>Manage customer orders</small>
                    </div>
                    <ArrowRight size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActive("Affiliaters")}
                  >
                    <div className="admin-workspace-icon">
                      <Handshake size={23} />
                    </div>
                    <div>
                      <strong>ZP-Affiliates</strong>
                      <small>Manage affiliate members</small>
                    </div>
                    <ArrowRight size={18} />
                  </button>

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