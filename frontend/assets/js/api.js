const API = "http://localhost:8080/api";

async function api(path, method = "GET", body) {
    const headers = { "Content-Type": "application/json" };
    const token = localStorage.getItem("token");
    if (token && !path.startsWith("/auth/")) {
        headers["Authorization"] = "Bearer " + token;
    }

    const response = await fetch(API + path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
        const fields = data?.errors ? JSON.stringify(data.errors) : "";
        throw new Error((data?.detail || "Error " + response.status) + " " + fields);
    }
    return data;
}

window.MediConnectAPI = {
    auth: {
        async register(payload) {
            const data = await api("/auth/register", "POST", payload);

            if (data?.token) {
                localStorage.setItem("token", data.token);
                localStorage.setItem("userId", data.userId);
            }

            return data;
        },

        async login(payload) {
            const data = await api("/auth/login", "POST", payload);

            if (data?.token) {
                localStorage.setItem("token", data.token);
                localStorage.setItem("userId", data.userId);
            }

            return data;
        }
    }
};
