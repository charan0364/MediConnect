/* Connects every page to the Spring Boot backend. */
const API = window.MEDICONNECT_API_URL || "http://localhost:8080/api";

const PRIVATE_PAGES = ["", "index.html", "find-doctors.html", "network.html", "profile.html",
    "edit-profile.html", "create-post.html", "messages.html", "notifications.html"];
const CURRENT_PAGE = window.location.pathname.split("/").pop().toLowerCase();

function clearSession() {
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
}

async function api(path, method = "GET", body) {
    const headers = { "Content-Type": "application/json" };
    const token = localStorage.getItem("token");
    if (token && !path.startsWith("/auth/")) {
        headers["Authorization"] = "Bearer " + token;
    }

    let response;
    try {
        response = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
        throw new Error("Cannot reach the backend. Check that it is running.");
    }

    // An expired login sends you back to the login page
    if (response.status === 401 && !path.startsWith("/auth/")) {
        clearSession();
        window.location.href = "login.html";
    }

    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }

    if (!response.ok) {
        const fields = data?.errors
            ? Object.entries(data.errors).map(([k, v]) => `${k}: ${v}`).join(", ")
            : "";
        throw new Error([data?.detail || "Error " + response.status, fields].filter(Boolean).join(" - "));
    }
    return data;
}

async function startSession(path, payload) {
    const result = await api(path, "POST", payload);
    localStorage.setItem("token", result.token);
    localStorage.setItem("userId", result.userId);
    return result;
}

window.MediConnectAPI = {
    getToken: () => localStorage.getItem("token"),
    getUserId: () => Number(localStorage.getItem("userId")),
    auth: {
        login: (payload) => startSession("/auth/login", payload),
        register: (payload) => startSession("/auth/register", payload),
        logout: clearSession
    },
    posts: {
        getFeed: () => api("/posts"),
        create: (payload) => api("/posts", "POST", payload),
        remove: (id) => api(`/posts/${id}`, "DELETE"),
        setLiked: (id, liked) => api(`/posts/${id}/like`, liked ? "PUT" : "DELETE"),
        getComments: (id) => api(`/posts/${id}/comments`),
        addComment: (id, content) => api(`/posts/${id}/comments`, "POST", { content }),
        removeComment: (id) => api(`/comments/${id}`, "DELETE")
    },
    doctors: {
        search: (filters = {}) => api("/doctors?" + new URLSearchParams(filters)),
        getById: (id) => api(`/doctors/${encodeURIComponent(id)}`),
        getCurrentProfile: () => api("/doctors/me"),
        updateProfile: (payload) => api("/doctors/me", "PUT", payload)
    },
    network: {
        getConnections: () => api("/connections"),
        getInvitations: () => api("/connections/pending"),
        getSent: () => api("/connections/sent"),
        sendRequest: (doctorId) => api(`/connections/${doctorId}`, "POST"),
        acceptRequest: (id) => api(`/connections/${id}/accept`, "PUT"),
        rejectRequest: (id) => api(`/connections/${id}/reject`, "PUT"),
        remove: (id) => api(`/connections/${id}`, "DELETE")
    }
};

if (PRIVATE_PAGES.includes(CURRENT_PAGE) && !localStorage.getItem("token")) {
    window.location.replace("login.html");
}
