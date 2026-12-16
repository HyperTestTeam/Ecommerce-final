import React, { useEffect, useMemo, useState } from "react";
import "./AdminDashboard.css";

import {
  ArrowRight,
  UserRound,
  ShieldCheck,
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
  Store,
  Handshake,
  RefreshCw,
  Search,
  Bell,
  BellRing,
  Check,
  Trash2,
  Send,
  Mail,
  MessageSquareText,
} from "lucide-react";

import { fetchProducts } from "../utils/store.js";

import {
  Brand,
  ProductDetailsForm,
  AdminProductSubmissions,
  CustomerProductsAdmin,
  Stat,
} from "./StoreComponents.jsx";

const API_BASE_URL = "http://127.0.0.1:8000/api";

const USERS_PER_PAGE = 10;
const AFFILIATES_PER_PAGE = 10;
const ENQUIRIES_PER_PAGE = 10;

const getArray = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.affiliates)) return data.affiliates;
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
  ).toLowerCase().trim();

const isSeller = (user) => {
  const role = getUserRole(user);

  return (
    role === "seller" ||
    role === "vendor" ||
    user.is_seller === true ||
    user.is_vendor === true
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
    throw new Error(
      "The server returned an invalid response. Check the Django terminal."
    );
  }
};

const formatUserDate = (dateValue) => {
  if (!dateValue) return "N/A";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function AdminDashboard({ user, onLogout }) {
  const [active, setActive] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [productsList, setProductsList] = useState([]);
  const [usersList, setUsersList] = useState([]);

  const [productsLoading, setProductsLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);

  const [productsError, setProductsError] = useState("");
  const [usersError, setUsersError] = useState("");

  // AFFILIATER STATE

  const [affiliatesList, setAffiliatesList] = useState([]);
  const [affiliatesLoading, setAffiliatesLoading] = useState(true);
  const [affiliatesError, setAffiliatesError] = useState("");
  const [affiliatesMessage, setAffiliatesMessage] = useState("");
  const [syncingAffiliates, setSyncingAffiliates] = useState(false);
  const [affiliatesSearch, setAffiliatesSearch] = useState("");
  const [affiliatesPage, setAffiliatesPage] = useState(1);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchNotice, setSearchNotice] = useState("");

  // USERS SEARCH AND PAGINATION

  const [usersSearch, setUsersSearch] = useState("");
  const [usersPage, setUsersPage] = useState(1);

  // NOTIFICATION STATE

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationFilter, setNotificationFilter] = useState("all");
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");

  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementText, setAnnouncementText] = useState("");
  const [announcementRecipient, setAnnouncementRecipient] = useState("all");
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);

  // CUSTOMER ENQUIRIES STATE

  const [customerEnquiries, setCustomerEnquiries] = useState([]);
  const [enquiriesLoading, setEnquiriesLoading] = useState(false);
  const [enquiriesError, setEnquiriesError] = useState("");
  const [enquiriesMessage, setEnquiriesMessage] = useState("");

  const [enquirySearch, setEnquirySearch] = useState("");
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState("all");
  const [enquiryUpdating, setEnquiryUpdating] = useState(null);
  const [enquiryReplies, setEnquiryReplies] = useState({});

  // CUSTOMER ENQUIRIES PAGINATION AND MESSAGE DROPDOWN

  const [enquiriesPage, setEnquiriesPage] = useState(1);
  const [expandedMessageId, setExpandedMessageId] = useState(null);

  const adminUser = {
    name: user?.name || user?.full_name || "Administrator",
    email: user?.email || "admin@zaylo.com",
  };

  // SIDEBAR NAVIGATION

  const nav = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Product Details", icon: Plus },
    { name: "Products", icon: Boxes },
    { name: "Requests", icon: ClipboardList },
    { name: "Customer Enquiries", icon: MessageSquareText },
    { name: "Categories", icon: Tags },
    { name: "Total Users", icon: Users },
    { name: "Affiliaters", icon: Handshake },
    { name: "Notifications", icon: Bell },
    { name: "Profile", icon: UserRound },
  ];

  const getAuthHeaders = () => {
    const token = sessionStorage.getItem("zaylo_access_token");

    if (!token) {
      throw new Error("Access token missing. Please login again.");
    }

    return {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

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

  // LOAD REGISTERED USERS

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

      setUsersList(getArray(result));
      setUsersPage(1);
    } catch (error) {
      console.error("Users API Error:", error);
      setUsersError(error.message || "Unable to load users.");
      setUsersList([]);
    } finally {
      setUsersLoading(false);
    }
  };

  // LOAD AFFILIATERS FROM SEPARATE DJANGO APP

  const loadAffiliates = async () => {
    setAffiliatesLoading(true);
    setAffiliatesError("");

    try {
      const response = await fetch(`${API_BASE_URL}/affiliaters/`, {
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

      setAffiliatesList(getArray(result));
      setAffiliatesPage(1);
    } catch (error) {
      console.error("Affiliaters API Error:", error);
      setAffiliatesError(
        error.message || "Unable to load affiliate registrations."
      );
      setAffiliatesList([]);
    } finally {
      setAffiliatesLoading(false);
    }
  };

  // SYNC AFFILIATERS FROM SOURCE APPLICATION

  const syncAffiliates = async () => {
    setSyncingAffiliates(true);
    setAffiliatesError("");
    setAffiliatesMessage("");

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
          getErrorMessage(result, "Unable to sync affiliate registrations.")
        );
      }

      setAffiliatesMessage(
        result.message || "Affiliate registrations synced successfully."
      );

      await loadAffiliates();
    } catch (error) {
      console.error("Affiliaters Sync Error:", error);
      setAffiliatesError(
        error.message || "Unable to sync affiliate registrations."
      );
    } finally {
      setSyncingAffiliates(false);
    }
  };

  // LOAD ADMIN NOTIFICATIONS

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

      const enquiryList = Array.isArray(result.enquiries)
        ? result.enquiries
        : [];

      setCustomerEnquiries(enquiryList);

      setEnquiryReplies((previous) => {
        const updatedReplies = { ...previous };

        enquiryList.forEach((enquiry) => {
          if (updatedReplies[enquiry.id] === undefined) {
            updatedReplies[enquiry.id] = enquiry.admin_reply || "";
          }
        });

        return updatedReplies;
      });
    } catch (error) {
      console.error("Customer Enquiries API Error:", error);
      setEnquiriesError(error.message || "Unable to load enquiries.");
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
      const response = await fetch(
        `${API_BASE_URL}/users/admin/enquiries/${enquiryId}/`,
        {
          method: "PATCH",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updates),
        }
      );

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "Unable to update enquiry.")
        );
      }

      setEnquiriesMessage("Customer enquiry updated successfully.");

      await loadCustomerEnquiries();
    } catch (error) {
      console.error("Update Enquiry Error:", error);
      setEnquiriesError(error.message || "Unable to update enquiry.");
    } finally {
      setEnquiryUpdating(null);
    }
  };

  // FILTER CUSTOMER ENQUIRIES

  const filteredCustomerEnquiries = useMemo(() => {
    const query = normalizeSearch(enquirySearch);

    return customerEnquiries.filter((enquiry) => {
      const matchesStatus =
        enquiryStatusFilter === "all" ||
        enquiry.status === enquiryStatusFilter;

      const searchableText = [
        enquiry.customer_name,
        enquiry.customer_email,
        enquiry.enquiry_type,
        enquiry.subject,
        enquiry.message,
        enquiry.status,
      ]
        .filter(Boolean)
        .join(" ");

      const matchesQuery =
        !query || matchesSearch(searchableText, query);

      return matchesStatus && matchesQuery;
    });
  }, [customerEnquiries, enquirySearch, enquiryStatusFilter]);

  // CUSTOMER ENQUIRIES PAGINATION

  const totalEnquiryPages = Math.ceil(
    filteredCustomerEnquiries.length / ENQUIRIES_PER_PAGE
  );

  const currentEnquiriesPage = Math.min(
    enquiriesPage,
    Math.max(totalEnquiryPages, 1)
  );

  const paginatedCustomerEnquiries = useMemo(() => {
    const startIndex =
      (currentEnquiriesPage - 1) * ENQUIRIES_PER_PAGE;

    return filteredCustomerEnquiries.slice(
      startIndex,
      startIndex + ENQUIRIES_PER_PAGE
    );
  }, [filteredCustomerEnquiries, currentEnquiriesPage]);

  const firstEnquiryIndex =
    filteredCustomerEnquiries.length === 0
      ? 0
      : (currentEnquiriesPage - 1) * ENQUIRIES_PER_PAGE + 1;

  const lastEnquiryIndex = Math.min(
    currentEnquiriesPage * ENQUIRIES_PER_PAGE,
    filteredCustomerEnquiries.length
  );

  // MARK NOTIFICATION READ / UNREAD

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
    } catch (error) {
      console.error("Update Notification Error:", error);
      setNotificationError(error.message || "Unable to update notification.");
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
      setNotificationMessage("Notification deleted.");
    } catch (error) {
      console.error("Delete Notification Error:", error);
      setNotificationError(error.message || "Unable to delete notification.");
    }
  };

  // SEND ANNOUNCEMENT TO CUSTOMERS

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

    try {
      const payload = { title, message };

      if (announcementRecipient !== "all") {
        payload.recipient_ids = [Number(announcementRecipient)];
      }

      const response = await fetch(
        `${API_BASE_URL}/users/notifications/send/`,
        {
          method: "POST",
          headers: {
            ...getAuthHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "Unable to send announcement.")
        );
      }

      setAnnouncementTitle("");
      setAnnouncementText("");
      setAnnouncementRecipient("all");

      setNotificationMessage(
        `Announcement sent successfully to ${result.recipients_count ?? "the selected"} customer(s).`
      );

      await loadNotifications(notificationFilter);
    } catch (error) {
      console.error("Send Announcement Error:", error);
      setNotificationError(error.message || "Unable to send announcement.");
    } finally {
      setSendingAnnouncement(false);
    }
  };

  // INITIAL DATA LOAD

  useEffect(() => {
    loadProducts();
    loadUsers();
    loadAffiliates();
    loadNotifications("all");
  }, []);

  useEffect(() => {
    if (active === "Notifications") {
      loadNotifications(notificationFilter);
    }
  }, [active, notificationFilter]);

  useEffect(() => {
    if (active === "Customer Enquiries") {
      loadCustomerEnquiries();
    }
  }, [active]);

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

  const sellersList = useMemo(
    () => usersList.filter(isSeller),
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

  // FILTERED AFFILIATERS

  const filteredAffiliates = useMemo(() => {
    const query = normalizeSearch(affiliatesSearch);

    if (!query) return affiliatesList;

    return affiliatesList.filter((affiliate) =>
      matchesSearch(
        [
          affiliate.full_name,
          affiliate.name,
          affiliate.email,
          affiliate.mobile_number,
          affiliate.phone,
          affiliate.phone_number,
          affiliate.gender,
          affiliate.source_applicant_id,
          affiliate.id,
        ]
          .filter(Boolean)
          .join(" "),
        query
      )
    );
  }, [affiliatesList, affiliatesSearch]);

  // AFFILIATERS PAGINATION

  const totalAffiliatePages = Math.ceil(
    filteredAffiliates.length / AFFILIATES_PER_PAGE
  );

  const currentAffiliatePage = Math.min(
    affiliatesPage,
    Math.max(totalAffiliatePages, 1)
  );

  const paginatedAffiliates = useMemo(() => {
    const startIndex =
      (currentAffiliatePage - 1) * AFFILIATES_PER_PAGE;

    return filteredAffiliates.slice(
      startIndex,
      startIndex + AFFILIATES_PER_PAGE
    );
  }, [filteredAffiliates, currentAffiliatePage]);

  const firstAffiliateIndex =
    filteredAffiliates.length === 0
      ? 0
      : (currentAffiliatePage - 1) * AFFILIATES_PER_PAGE + 1;

  const lastAffiliateIndex = Math.min(
    currentAffiliatePage * AFFILIATES_PER_PAGE,
    filteredAffiliates.length
  );

  const verifiedAffiliateEmails = affiliatesList.filter(
    (affiliate) => affiliate.email_verified === true
  ).length;

  const verifiedAffiliateMobiles = affiliatesList.filter(
    (affiliate) => affiliate.mobile_verified === true
  ).length;

  // FILTERED USERS

  const filteredUsers = useMemo(() => {
    const query = normalizeSearch(usersSearch);

    if (!query) return usersList;

    return usersList.filter((customer) => {
      const searchableText = [
        getCustomerName(customer),
        customer.email,
        customer.username,
        customer.phone,
        customer.phone_number,
        customer.mobile,
        customer.mobile_number,
        getUserRole(customer),
        customer.id,
      ]
        .filter(Boolean)
        .join(" ");

      return matchesSearch(searchableText, query);
    });
  }, [usersList, usersSearch]);

  // USERS PAGINATION

  const totalUsersPages = Math.ceil(
    filteredUsers.length / USERS_PER_PAGE
  );

  const currentUsersPage = Math.min(
    usersPage,
    Math.max(totalUsersPages, 1)
  );

  const paginatedUsers = useMemo(() => {
    const startIndex = (currentUsersPage - 1) * USERS_PER_PAGE;

    return filteredUsers.slice(
      startIndex,
      startIndex + USERS_PER_PAGE
    );
  }, [filteredUsers, currentUsersPage]);

  const firstUserIndex =
    filteredUsers.length === 0
      ? 0
      : (currentUsersPage - 1) * USERS_PER_PAGE + 1;

  const lastUserIndex = Math.min(
    currentUsersPage * USERS_PER_PAGE,
    filteredUsers.length
  );

  const activeUsersCount = usersList.filter(
    (customer) => customer.is_active !== false
  ).length;

  const inactiveUsersCount = usersList.filter(
    (customer) => customer.is_active === false
  ).length;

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

    if (active === "Customer Enquiries") {
      await loadCustomerEnquiries();
    }
  };

  const handleProductSubmitted = async () => {
    await loadProducts();
    setActive("Products");
  };

  // ADMIN NAVBAR SEARCH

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
        (query.length >= 3 && (term.includes(query) || query.includes(term)))
    );

    if (isZayloSearch) {
      results.push({
        title: "Admin Dashboard",
        description: "ZAYLO E-Commerce Website – Administration Dashboard",
        type: "section",
        value: "Dashboard",
        icon: LayoutDashboard,
      });
    }

    addResult(
      "Admin Dashboard",
      "Main dashboard and store overview",
      "Dashboard",
      LayoutDashboard,
      [
        "admin", "overview", "total products", "categories",
        "total users", "registered accounts", "out of stock",
        "sellers", "affiliates", "recent products", "store activity",
        "store health", "refresh dashboard", "sales", "revenue",
        "pending requests", "inventory status", "quick actions",
      ]
    );

    addResult(
      "Product Details",
      "Add and manage product information",
      "Product Details",
      Plus,
      [
        "add product", "create product", "new product",
        "product name", "selling price", "description", "brand",
        "product image", "upload image", "stock quantity",
        "availability", "product category", "subcategory",
        "product specifications", "save product", "submit product",
      ]
    );

    addResult(
      "Products",
      "View and manage all store products",
      "Products",
      Boxes,
      [
        "all products", "product list", "manage products",
        "edit product", "delete product", "update product",
        "inventory", "customer products",
      ]
    );

    addResult(
      "Requests",
      "View product submissions and activity",
      "Requests",
      ClipboardList,
      [
        "product activity", "product requests", "submissions",
        "product submissions", "pending requests", "approval",
      ]
    );

    addResult(
      "Customer Enquiries",
      "View customer questions and support requests",
      "Customer Enquiries",
      MessageSquareText,
      [
        "customer enquiries", "customer enquiry",
        "customer messages", "help center", "contact form",
        "support requests", "customer support", "general enquiry",
        "order related", "payment issue", "return refund",
        "delivery issue",
      ]
    );

    addResult(
      "Categories",
      "View all store product categories",
      "Categories",
      Tags,
      [
        "all categories", "store categories", "product categories",
        "category list", "category management", "browse categories",
      ]
    );

    addResult(
      "Affiliaters",
      "View registered affiliate accounts",
      "Affiliaters",
      Handshake,
      [
        "affiliater", "affiliaters", "affiliate", "affiliates",
        "affiliate users", "affiliate accounts", "affiliate marketers",
      ]
    );

    addResult(
      "Notifications",
      "View alerts and send announcements to customers",
      "Notifications",
      Bell,
      [
        "notification", "notifications", "alerts", "unread",
        "read", "announcements", "send announcement",
        "customer message", "registration alert",
      ]
    );

    addResult(
      "Profile",
      "View administrator account information",
      "Profile",
      UserRound,
      [
        "administrator profile", "admin profile", "admin name",
        "admin email", "access level", "account details",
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

    // SEARCH INDIVIDUAL AFFILIATERS

    affiliatesList.forEach((affiliate) => {
      const affiliateName =
        affiliate.full_name || affiliate.name || "Affiliate";

      const email = affiliate.email || "";
      const phone =
        affiliate.mobile_number ||
        affiliate.phone ||
        affiliate.phone_number ||
        "";

      const searchableText = [
        affiliateName,
        email,
        phone,
        affiliate.gender,
        affiliate.source_applicant_id,
        affiliate.id,
      ]
        .filter(Boolean)
        .join(" ");

      if (matchesSearch(searchableText, query)) {
        const descriptionParts = ["Registered affiliater"];

        if (email) descriptionParts.push(email);
        if (phone) descriptionParts.push(phone);

        results.push({
          title: affiliateName,
          description: descriptionParts.join(" · "),
          type: "affiliate",
          value: "Affiliaters",
          icon: Handshake,
          affiliateId: affiliate.id || affiliate.source_applicant_id,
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
  }, [
    searchQuery,
    productsList,
    usersList,
    affiliatesList,
    categoriesList,
  ]);

  // SELECT SEARCH RESULT

  const handleSearchSelect = (result) => {
    setSearchQuery("");
    setSearchOpen(false);
    setSearchNotice("");
    setMobileOpen(false);
    setActive(result.value);

    if (result.type === "user") {
      setUsersSearch(result.title);
      setUsersPage(1);
    }

    if (result.type === "affiliate") {
      setAffiliatesSearch(result.title);
      setAffiliatesPage(1);
    }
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

  // NOTIFICATION DATE FORMAT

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

  // ADMIN DASHBOARD UI

  return (
    <div className="admin-shell">
      <header className="admin-top">
        <div className="admin-brand">
          <Brand light />
          <span>ADMIN CONSOLE</span>
        </div>

        {/* ADMIN SEARCH BAR */}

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
              {(usersLoading || affiliatesLoading) && (
                <div className="admin-search-empty">
                  <span>Loading registered accounts...</span>
                </div>
              )}

              {searchResults.length > 0 ? (
                searchResults.map((result, index) => {
                  const ResultIcon = result.icon;

                  return (
                    <button
                      type="button"
                      className="admin-search-result"
                      key={`${result.title}-${result.value}-${result.userId || result.affiliateId || index}`}
                      onClick={() => handleSearchSelect(result)}
                    >
                      <span className="admin-search-result-icon">
                        <ResultIcon size={17} />
                      </span>

                      <span className="admin-search-result-text">
                        <b>{result.title}</b>
                        <small>{result.description}</small>
                      </span>

                      <ChevronRight size={16} />
                    </button>
                  );
                })
              ) : !usersLoading && !affiliatesLoading ? (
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
                disabled={
                  productsLoading ||
                  usersLoading ||
                  affiliatesLoading
                }
                title="Refresh Dashboard Data"
              >
                <RefreshCw
                  size={15}
                  className={
                    productsLoading ||
                    usersLoading ||
                    affiliatesLoading
                      ? "refresh-spinning"
                      : ""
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
                  icon={Store}
                  label="Sellers"
                  value={
                    usersLoading
                      ? "..."
                      : sellersList.length.toLocaleString("en-IN")
                  }
                  change="Registered seller accounts"
                />

                <Stat
                  icon={Handshake}
                  label="Affiliaters"
                  value={
                    affiliatesLoading
                      ? "..."
                      : affiliatesList.length.toLocaleString("en-IN")
                  }
                  change={
                    affiliatesError
                      ? "Unable to load affiliaters"
                      : "Registered affiliate accounts"
                  }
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
                    <b><i></i>Active</b>
                  </div>

                  <div className="health-foot">
                    <span>Out of Stock Products</span>
                    <b>{productsLoading ? "..." : outOfStockProducts.length}</b>
                  </div>

                  <div className="health-foot">
                    <span>Sellers</span>
                    <b>{usersLoading ? "..." : sellersList.length}</b>
                  </div>

                  <div className="health-foot">
                    <span>Affiliaters</span>
                    <b>
                      {affiliatesLoading ? "..." : affiliatesList.length}
                    </b>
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

          {/* EXISTING PRODUCT REQUESTS */}

          {active === "Requests" && (
            <AdminProductSubmissions title="Product Activity" />
          )}

          {/* CUSTOMER ENQUIRIES */}

          {active === "Customer Enquiries" && (
            <section className="admin-panel full-panel customer-enquiries-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">CUSTOMER SUPPORT</span>
                  <h2>Customer Enquiries</h2>
                  <p>
                    View and respond to enquiries submitted through the Help Center.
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

              {/* ENQUIRY STATISTICS */}

              <div className="users-stats">
                <div className="users-stat-card">
                  <span>Total Enquiries</span>
                  <strong>{customerEnquiries.length}</strong>
                  <small>All customer enquiries</small>
                </div>

                <div className="users-stat-card">
                  <span>Pending</span>
                  <strong className="users-inactive-number">
                    {
                      customerEnquiries.filter(
                        (item) => item.status === "Pending"
                      ).length
                    }
                  </strong>
                  <small>Waiting for response</small>
                </div>

                <div className="users-stat-card">
                  <span>Resolved</span>
                  <strong className="users-active-number">
                    {
                      customerEnquiries.filter(
                        (item) => item.status === "Resolved"
                      ).length
                    }
                  </strong>
                  <small>Successfully resolved</small>
                </div>
              </div>

              {/* SEARCH AND FILTER */}

              <div className="users-toolbar">
                <div className="users-search-box">
                  <Search size={18} />

                  <input
                    type="search"
                    placeholder="Search name, email, subject or message..."
                    value={enquirySearch}
                    onChange={(event) => {
                      setEnquirySearch(event.target.value);
                      setEnquiriesPage(1);
                      setExpandedMessageId(null);
                    }}
                  />

                  {enquirySearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setEnquirySearch("");
                        setEnquiriesPage(1);
                        setExpandedMessageId(null);
                      }}
                      aria-label="Clear enquiry search"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <select
                  value={enquiryStatusFilter}
                  onChange={(event) => {
                    setEnquiryStatusFilter(event.target.value);
                    setEnquiriesPage(1);
                    setExpandedMessageId(null);
                  }}
                >
                  <option value="all">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Rejected">Rejected</option>
                </select>

                <span className="users-result-count">
                  {filteredCustomerEnquiries.length} enquiries found
                </span>
              </div>

              {/* ENQUIRY LIST */}

              {enquiriesLoading ? (
                <div className="users-empty-state">
                  <RefreshCw size={25} className="refresh-spinning" />
                  <p>Loading customer enquiries...</p>
                </div>
              ) : filteredCustomerEnquiries.length === 0 ? (
                <div className="users-empty-state">
                  <MessageSquareText size={35} />
                  <h3>No Enquiries Found</h3>
                  <p>
                    {enquirySearch || enquiryStatusFilter !== "all"
                      ? "No enquiries match your search or selected filter."
                      : "Customer enquiries submitted through Help Center will appear here."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="customer-enquiries-list">
                    {paginatedCustomerEnquiries.map((enquiry) => (
                      <article
                        className="customer-enquiry-card"
                        key={enquiry.id}
                      >
                        <div className="customer-enquiry-header">
                          <div className="customer-enquiry-user">
                            <span className="users-table-avatar">
                              {(enquiry.customer_name || "C")
                                .charAt(0)
                                .toUpperCase()}
                            </span>

                            <div>
                              <strong>{enquiry.customer_name}</strong>
                              <small>{enquiry.customer_email}</small>
                            </div>
                          </div>

                          <span
                            className={`status-pill ${
                              enquiry.status === "Resolved"
                                ? "status-available"
                                : enquiry.status === "Rejected"
                                  ? "status-out-stock"
                                  : "status-pending"
                            }`}
                          >
                            {enquiry.status}
                          </span>
                        </div>

                        <div className="customer-enquiry-details">
                          <div>
                            <span>ENQUIRY TYPE</span>
                            <strong>{enquiry.enquiry_type}</strong>
                          </div>

                          <div>
                            <span>SUBJECT</span>
                            <strong>{enquiry.subject}</strong>
                          </div>

                          <div>
                            <span>SUBMITTED DATE</span>
                            <strong>
                              {formatNotificationDate(enquiry.created_at)}
                            </strong>
                          </div>
                        </div>

                        {/* CUSTOMER MESSAGE DROPDOWN */}

                        <div className="customer-enquiry-message">
                          <span>CUSTOMER MESSAGE</span>

                          <p
                            className={
                              expandedMessageId === enquiry.id
                                ? "enquiry-message-expanded"
                                : "enquiry-message-collapsed"
                            }
                          >
                            {enquiry.message || "No message provided."}
                          </p>

                          {enquiry.message &&
                            enquiry.message.length > 120 && (
                              <button
                                type="button"
                                className="enquiry-message-toggle"
                                onClick={() =>
                                  setExpandedMessageId((previous) =>
                                    previous === enquiry.id
                                      ? null
                                      : enquiry.id
                                  )
                                }
                              >
                                {expandedMessageId === enquiry.id
                                  ? "Hide Message"
                                  : "View Full Message"}

                                <ChevronRight
                                  size={15}
                                  className={
                                    expandedMessageId === enquiry.id
                                      ? "enquiry-chevron-expanded"
                                      : ""
                                  }
                                />
                              </button>
                            )}
                        </div>

                        {/* ADMIN STATUS AND REPLY */}

                        <div className="customer-enquiry-admin">
                          <label htmlFor={`enquiry-status-${enquiry.id}`}>
                            Update Status
                          </label>

                          <select
                            id={`enquiry-status-${enquiry.id}`}
                            value={enquiry.status}
                            disabled={enquiryUpdating === enquiry.id}
                            onChange={(event) =>
                              updateCustomerEnquiry(enquiry.id, {
                                status: event.target.value,
                              })
                            }
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                            <option value="Rejected">Rejected</option>
                          </select>

                          <label htmlFor={`enquiry-reply-${enquiry.id}`}>
                            Admin Reply
                          </label>

                          <textarea
                            id={`enquiry-reply-${enquiry.id}`}
                            rows={3}
                            placeholder="Write a reply to this customer..."
                            value={
                              enquiryReplies[enquiry.id] ??
                              enquiry.admin_reply ??
                              ""
                            }
                            onChange={(event) =>
                              setEnquiryReplies((previous) => ({
                                ...previous,
                                [enquiry.id]: event.target.value,
                              }))
                            }
                          />

                          <button
                            type="button"
                            className="announcement-send-btn"
                            disabled={enquiryUpdating === enquiry.id}
                            onClick={() =>
                              updateCustomerEnquiry(enquiry.id, {
                                admin_reply:
                                  enquiryReplies[enquiry.id] ??
                                  enquiry.admin_reply ??
                                  "",
                              })
                            }
                          >
                            <Send size={15} />
                            {enquiryUpdating === enquiry.id
                              ? "Saving..."
                              : "Save Reply"}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>

                  {/* CUSTOMER ENQUIRIES PAGINATION */}

                  {filteredCustomerEnquiries.length > ENQUIRIES_PER_PAGE && (
                    <div className="users-pagination enquiry-pagination">
                      <div className="users-pagination-info">
                        Showing <strong>{firstEnquiryIndex}</strong> to{" "}
                        <strong>{lastEnquiryIndex}</strong> of{" "}
                        <strong>{filteredCustomerEnquiries.length}</strong>{" "}
                        enquiries
                      </div>

                      <div className="users-pagination-controls">
                        <button
                          type="button"
                          className="users-page-btn"
                          disabled={currentEnquiriesPage === 1}
                          onClick={() => {
                            setEnquiriesPage((page) =>
                              Math.max(1, page - 1)
                            );
                            setExpandedMessageId(null);
                          }}
                        >
                          Previous
                        </button>

                        {Array.from(
                          { length: totalEnquiryPages },
                          (_, index) => index + 1
                        )
                          .filter(
                            (page) =>
                              page === 1 ||
                              page === totalEnquiryPages ||
                              Math.abs(page - currentEnquiriesPage) <= 1
                          )
                          .map((page, index, pages) => {
                            const previousPage = pages[index - 1];

                            return (
                              <React.Fragment key={page}>
                                {previousPage &&
                                  page - previousPage > 1 && (
                                    <span className="users-page-dots">
                                      ...
                                    </span>
                                  )}

                                <button
                                  type="button"
                                  className={`users-page-number ${
                                    currentEnquiriesPage === page
                                      ? "active"
                                      : ""
                                  }`}
                                  onClick={() => {
                                    setEnquiriesPage(page);
                                    setExpandedMessageId(null);
                                  }}
                                >
                                  {page}
                                </button>
                              </React.Fragment>
                            );
                          })}

                        <button
                          type="button"
                          className="users-page-btn"
                          disabled={
                            currentEnquiriesPage === totalEnquiryPages
                          }
                          onClick={() => {
                            setEnquiriesPage((page) =>
                              Math.min(totalEnquiryPages, page + 1)
                            );
                            setExpandedMessageId(null);
                          }}
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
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

          {/* AFFILIATERS */}

          {active === "Affiliaters" && (
            <section className="admin-panel full-panel users-management-panel">
              <div className="users-header">
                <div>
                  <span className="eyebrow">AFFILIATE MANAGEMENT</span>
                  <h2>Registered Affiliaters</h2>
                  <p>
                    View and monitor affiliate registrations received from the
                    affiliate registration application.
                  </p>
                </div>

                <div className="users-total-badge">
                  <Handshake size={19} />
                  <div>
                    <strong>{affiliatesList.length}</strong>
                    <small>Total Affiliaters</small>
                  </div>
                </div>
              </div>

              <div className="users-toolbar">
                <div className="users-search-box">
                  <Search size={19} />

                  <input
                    type="search"
                    placeholder="Search name, email, mobile or gender..."
                    value={affiliatesSearch}
                    onChange={(event) => {
                      setAffiliatesSearch(event.target.value);
                      setAffiliatesPage(1);
                    }}
                  />

                  {affiliatesSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setAffiliatesSearch("");
                        setAffiliatesPage(1);
                      }}
                      aria-label="Clear affiliate search"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>

                <span className="users-result-count">
                  {filteredAffiliates.length} affiliaters found
                </span>

                <button
                  type="button"
                  className="dashboard-refresh"
                  onClick={syncAffiliates}
                  disabled={syncingAffiliates}
                >
                  <RefreshCw
                    size={15}
                    className={
                      syncingAffiliates ? "refresh-spinning" : ""
                    }
                  />
                  {syncingAffiliates ? "Syncing..." : "Sync Affiliates"}
                </button>

                <button
                  type="button"
                  className="dashboard-refresh"
                  onClick={loadAffiliates}
                  disabled={affiliatesLoading}
                >
                  <RefreshCw
                    size={15}
                    className={
                      affiliatesLoading ? "refresh-spinning" : ""
                    }
                  />
                  Refresh
                </button>
              </div>

              {affiliatesMessage && (
                <div className="notification-alert notification-alert-success">
                  {affiliatesMessage}
                </div>
              )}

              {affiliatesError && (
                <div className="notification-alert notification-alert-error">
                  {affiliatesError}
                </div>
              )}

              <div className="users-stats">
                <div className="users-stat-card">
                  <span>Total Affiliaters</span>
                  <strong>{affiliatesList.length}</strong>
                  <small>All affiliate registrations</small>
                </div>

                <div className="users-stat-card">
                  <span>Email Verified</span>
                  <strong className="users-active-number">
                    {verifiedAffiliateEmails}
                  </strong>
                  <small>Verified email addresses</small>
                </div>

                <div className="users-stat-card">
                  <span>Mobile Verified</span>
                  <strong className="users-active-number">
                    {verifiedAffiliateMobiles}
                  </strong>
                  <small>Verified mobile numbers</small>
                </div>
              </div>

              {affiliatesLoading ? (
                <div className="users-empty-state">
                  <RefreshCw size={25} className="refresh-spinning" />
                  <p>Loading affiliate registrations...</p>
                </div>
              ) : filteredAffiliates.length === 0 ? (
                <div className="users-empty-state">
                  <Handshake size={35} />
                  <h3>No Affiliaters Found</h3>
                  <p>
                    {affiliatesError
                      ? "Unable to retrieve affiliate registrations. Check the API and try again."
                      : affiliatesSearch
                        ? "No affiliate registrations match your search."
                        : "Affiliate registrations synced from the source application will appear here."}
                  </p>

                  {affiliatesError && (
                    <button type="button" onClick={loadAffiliates}>
                      Try Again
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="users-table-wrapper">
                    <table className="users-table">
                      <thead>
                        <tr>
                          <th>AFFILIATE</th>
                          <th>EMAIL ADDRESS</th>
                          <th>MOBILE NUMBER</th>
                          <th>GENDER</th>
                          <th>EMAIL VERIFICATION</th>
                          <th>MOBILE VERIFICATION</th>
                          <th>REGISTERED DATE</th>
                        </tr>
                      </thead>

                      <tbody>
                        {paginatedAffiliates.map((affiliate) => {
                          const affiliateName =
                            affiliate.full_name ||
                            affiliate.name ||
                            "Affiliate";

                          const mobile =
                            affiliate.mobile_number ||
                            affiliate.phone ||
                            affiliate.phone_number ||
                            "N/A";

                          const emailVerified =
                            affiliate.email_verified === true;

                          const mobileVerified =
                            affiliate.mobile_verified === true;

                          return (
                            <tr
                              key={
                                affiliate.id ||
                                affiliate.source_applicant_id ||
                                affiliate.email
                              }
                            >
                              <td>
                                <div className="users-table-profile">
                                  <span className="users-table-avatar">
                                    {affiliateName.charAt(0).toUpperCase()}
                                  </span>

                                  <div>
                                    <strong>{affiliateName}</strong>
                                    <small>
                                      ID: #
                                      {affiliate.source_applicant_id ||
                                        affiliate.id ||
                                        "N/A"}
                                    </small>
                                  </div>
                                </div>
                              </td>

                              <td>
                                <span className="users-email">
                                  {affiliate.email || "N/A"}
                                </span>
                              </td>

                              <td>
                                <span className="users-phone">{mobile}</span>
                              </td>

                              <td>{affiliate.gender || "N/A"}</td>

                              <td>
                                <span
                                  className={`users-status-badge ${
                                    emailVerified ? "active" : "inactive"
                                  }`}
                                >
                                  <i></i>
                                  {emailVerified
                                    ? "Verified"
                                    : "Not Verified"}
                                </span>
                              </td>

                              <td>
                                <span
                                  className={`users-status-badge ${
                                    mobileVerified ? "active" : "inactive"
                                  }`}
                                >
                                  <i></i>
                                  {mobileVerified
                                    ? "Verified"
                                    : "Not Verified"}
                                </span>
                              </td>

                              <td>
                                <span className="users-joined-date">
                                  {formatUserDate(
                                    affiliate.source_created_at ||
                                      affiliate.created_at ||
                                      affiliate.synced_at
                                  )}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* AFFILIATERS PAGINATION */}

                  {filteredAffiliates.length > AFFILIATES_PER_PAGE && (
                    <div className="users-pagination">
                      <div className="users-pagination-info">
                        Showing <strong>{firstAffiliateIndex}</strong> to{" "}
                        <strong>{lastAffiliateIndex}</strong> of{" "}
                        <strong>{filteredAffiliates.length}</strong> affiliaters
                      </div>

                      <div className="users-pagination-controls">
                        <button
                          type="button"
                          className="users-page-btn"
                          disabled={currentAffiliatePage === 1}
                          onClick={() =>
                            setAffiliatesPage((page) =>
                              Math.max(1, page - 1)
                            )
                          }
                        >
                          Previous
                        </button>

                        {Array.from(
                          { length: totalAffiliatePages },
                          (_, index) => index + 1
                        )
                          .filter(
                            (page) =>
                              page === 1 ||
                              page === totalAffiliatePages ||
                              Math.abs(page - currentAffiliatePage) <= 1
                          )
                          .map((page, index, pages) => {
                            const previousPage = pages[index - 1];

                            return (
                              <React.Fragment key={page}>
                                {previousPage &&
                                  page - previousPage > 1 && (
                                    <span className="users-page-dots">
                                      ...
                                    </span>
                                  )}

                                <button
                                  type="button"
                                  className={`users-page-number ${
                                    currentAffiliatePage === page
                                      ? "active"
                                      : ""
                                  }`}
                                  onClick={() => setAffiliatesPage(page)}
                                >
                                  {page}
                                </button>
                              </React.Fragment>
                            );
                          })}

                        <button
                          type="button"
                          className="users-page-btn"
                          disabled={
                            currentAffiliatePage === totalAffiliatePages
                          }
                          onClick={() =>
                            setAffiliatesPage((page) =>
                              Math.min(totalAffiliatePages, page + 1)
                            )
                          }
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* TOTAL USERS */}

          {active === "Total Users" && (
            <section className="admin-panel full-panel users-management-panel">
              <div className="users-header">
                <div>
                  <span className="eyebrow">USER MANAGEMENT</span>
                  <h2>Registered Users</h2>
                  <p>Manage and monitor all registered ZAYLO accounts.</p>
                </div>

                <div className="users-total-badge">
                  <Users size={19} />
                  <div>
                    <strong>{usersList.length}</strong>
                    <small>Total Users</small>
                  </div>
                </div>
              </div>

              <div className="users-stats">
                <div className="users-stat-card">
                  <span>Total Registered</span>
                  <strong>{usersList.length}</strong>
                  <small>All registered accounts</small>
                </div>

                <div className="users-stat-card">
                  <span>Active Users</span>
                  <strong className="users-active-number">
                    {activeUsersCount}
                  </strong>
                  <small>Active accounts</small>
                </div>

                <div className="users-stat-card">
                  <span>Inactive Users</span>
                  <strong className="users-inactive-number">
                    {inactiveUsersCount}
                  </strong>
                  <small>Inactive accounts</small>
                </div>
              </div>

              <div className="users-toolbar">
                <div className="users-search-box">
                  <Search size={19} />

                  <input
                    type="search"
                    placeholder="Search by name, email, phone or role..."
                    value={usersSearch}
                    onChange={(event) => {
                      setUsersSearch(event.target.value);
                      setUsersPage(1);
                    }}
                  />

                  {usersSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setUsersSearch("");
                        setUsersPage(1);
                      }}
                      aria-label="Clear user search"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>

                <span className="users-result-count">
                  {filteredUsers.length} users found
                </span>
              </div>

              {usersLoading ? (
                <div className="users-empty-state">
                  <RefreshCw size={25} className="refresh-spinning" />
                  <p>Loading registered users...</p>
                </div>
              ) : usersError ? (
                <div className="users-empty-state users-error-state">
                  <PackageX size={30} />
                  <p>{usersError}</p>

                  <button type="button" onClick={loadUsers}>
                    Try Again
                  </button>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="users-empty-state">
                  <Users size={35} />
                  <h3>No Users Found</h3>
                  <p>
                    {usersSearch
                      ? "No users match your search."
                      : "No registered users available."}
                  </p>
                </div>
              ) : (
                <>
                  <div className="users-table-wrapper">
                    <table className="users-table">
                      <thead>
                        <tr>
                          <th>USER</th>
                          <th>EMAIL ADDRESS</th>
                          <th>PHONE NUMBER</th>
                          <th>ROLE</th>
                          <th>JOINED DATE</th>
                          <th>STATUS</th>
                        </tr>
                      </thead>

                      <tbody>
                        {paginatedUsers.map((customer) => {
                          const customerName = getCustomerName(customer);

                          const phone =
                            customer.phone ||
                            customer.phone_number ||
                            customer.mobile ||
                            customer.mobile_number ||
                            "N/A";

                          const role = getUserRole(customer) || "customer";
                          const isActive = customer.is_active !== false;

                          return (
                            <tr key={customer.id}>
                              <td>
                                <div className="users-table-profile">
                                  <span className="users-table-avatar">
                                    {customerName.charAt(0).toUpperCase()}
                                  </span>

                                  <div>
                                    <strong>{customerName}</strong>
                                    <small>ID: #{customer.id ?? "N/A"}</small>
                                  </div>
                                </div>
                              </td>

                              <td>
                                <span className="users-email">
                                  {customer.email || "N/A"}
                                </span>
                              </td>

                              <td>
                                <span className="users-phone">{phone}</span>
                              </td>

                              <td>
                                <span
                                  className={`users-role-badge ${role.toLowerCase().replace(/\s+/g, "-")}`}
                                >
                                  {role.charAt(0).toUpperCase() + role.slice(1)}
                                </span>
                              </td>

                              <td>
                                <span className="users-joined-date">
                                  {formatUserDate(
                                    customer.date_joined ||
                                    customer.created_at ||
                                    customer.created_on
                                  )}
                                </span>
                              </td>

                              <td>
                                <span
                                  className={`users-status-badge ${
                                    isActive ? "active" : "inactive"
                                  }`}
                                >
                                  <i></i>
                                  {isActive ? "Active" : "Inactive"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* USERS PAGINATION */}

                  <div className="users-pagination">
                    <div className="users-pagination-info">
                      Showing <strong>{firstUserIndex}</strong> to{" "}
                      <strong>{lastUserIndex}</strong> of{" "}
                      <strong>{filteredUsers.length}</strong> users
                    </div>

                    <div className="users-pagination-controls">
                      <button
                        type="button"
                        className="users-page-btn"
                        disabled={currentUsersPage === 1}
                        onClick={() =>
                          setUsersPage((page) => Math.max(1, page - 1))
                        }
                      >
                        Previous
                      </button>

                      {Array.from(
                        { length: totalUsersPages },
                        (_, index) => index + 1
                      )
                        .filter(
                          (page) =>
                            page === 1 ||
                            page === totalUsersPages ||
                            Math.abs(page - currentUsersPage) <= 1
                        )
                        .map((page, index, pages) => {
                          const previousPage = pages[index - 1];

                          return (
                            <React.Fragment key={page}>
                              {previousPage &&
                                page - previousPage > 1 && (
                                  <span className="users-page-dots">...</span>
                                )}

                              <button
                                type="button"
                                className={`users-page-number ${
                                  currentUsersPage === page ? "active" : ""
                                }`}
                                onClick={() => setUsersPage(page)}
                              >
                                {page}
                              </button>
                            </React.Fragment>
                          );
                        })}

                      <button
                        type="button"
                        className="users-page-btn"
                        disabled={currentUsersPage === totalUsersPages}
                        onClick={() =>
                          setUsersPage((page) =>
                            Math.min(totalUsersPages, page + 1)
                          )
                        }
                      >
                        Next
                      </button>
                    </div>
                  </div>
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
                    your customers.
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
                    placeholder="Write your announcement for customers..."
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
                    <option value="all">All Customers</option>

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

                  <div className="announcement-form-footer">
                    <small>
                      {announcementRecipient === "all"
                        ? "This announcement will be sent to all eligible customers."
                        : "This announcement will be sent to the selected customer."}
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
                      className={notificationLoading ? "refresh-spinning" : ""}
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
            </div>
          )}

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
    </div>
  );
}

export default AdminDashboard;