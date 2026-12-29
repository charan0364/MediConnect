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