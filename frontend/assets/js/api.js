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
    const isFile = body instanceof Blob;
    const headers = { "Content-Type": isFile ? body.type : "application/json" };
    const token = localStorage.getItem("token");
    if (token && !path.startsWith("/auth/")) {
        headers["Authorization"] = "Bearer " + token;
    }

    let response;
    try {
        response = await fetch(API + path, { method, headers, body: isFile ? body : body ? JSON.stringify(body) : undefined });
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
    // Saved pictures come back as "/api/files/..."; point them at the backend
    const picture = (key, value) =>
        ["photo", "banner", "authorPhoto"].includes(key) && typeof value === "string" && value.startsWith("/api/")
            ? API + value.slice(4) : value;
    try { data = text ? JSON.parse(text, picture) : null; } catch (e) { data = null; }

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

// The picture everyone gets until they add their own
window.MC_DEFAULT_AVATAR = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
    '<rect width="64" height="64" fill="#dbe3ec"/>' +
    '<circle cx="32" cy="25" r="12" fill="#7d8da1"/>' +
    '<path d="M10 62c2-15 11-21 22-21s20 6 22 21z" fill="#7d8da1"/></svg>');

// The banner everyone gets until they add their own
window.MC_DEFAULT_BANNER = "data:image/svg+xml," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 200" preserveAspectRatio="xMidYMid slice">' +
    '<rect width="800" height="200" fill="#12395f"/>' +
    '<circle cx="660" cy="40" r="150" fill="#1b5380"/><circle cx="760" cy="190" r="110" fill="#1f7a80"/></svg>');

window.MC_fileUrl = (key) => `${API}/files/${key}`;

/* Shrinks a chosen picture before upload. square: crop to the middle. max: longest side in pixels. */
window.MC_resizePhoto = async function (file, { square = true, max = 512 } = {}) {
    if (!["image/jpeg", "image/png"].includes(file.type)) {
        throw new Error("Choose a JPG or PNG picture.");
    }
    const image = await createImageBitmap(file);
    const crop = Math.min(image.width, image.height);
    const width = square ? crop : image.width;
    const height = square ? crop : image.height;
    const scale = Math.min(1, max / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (image.width - width) / 2, (image.height - height) / 2, width, height,
        0, 0, canvas.width, canvas.height);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
};

/* Resizes and uploads a picture, and returns the key the backend gave it. */
window.MC_uploadImage = async function (file, options) {
    const result = await api("/media", "POST", await window.MC_resizePhoto(file, options));
    return result.key;
};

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
        updateProfile: (payload) => api("/doctors/me", "PUT", payload),
        updatePhoto: (key) => api("/doctors/me/photo", "PUT", { key }),
        updateBanner: (key) => api("/doctors/me/banner", "PUT", { key })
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
