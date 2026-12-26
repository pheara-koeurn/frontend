(() => {
  "use strict";

  const tokenKey = "gymcare-access-token";
  const defaultBaseUrl = "http://localhost:3000/api/v1";
  const configuredBaseUrl = document.querySelector('meta[name="gymcare-api-url"]')?.content
    || window.GYMCARE_API_URL
    || defaultBaseUrl;
  const baseUrl = configuredBaseUrl.replace(/\/+$/, "");
  const isLegacyBackend = /\/api$/.test(baseUrl);

  function getToken() {
    try {
      return sessionStorage.getItem(tokenKey) || "";
    } catch (error) {
      console.error("GymCare could not read the saved sign-in session.", error);
      return "";
    }
  }

  function setToken(token) {
    try {
      sessionStorage.setItem(tokenKey, token);
    } catch (error) {
      console.error("GymCare could not save the sign-in session.", error);
      throw new Error("Your browser could not save the sign-in session. Please enable session storage and try again.");
    }
  }

  function clearToken() {
    try {
      sessionStorage.removeItem(tokenKey);
    } catch (error) {
      console.error("GymCare could not clear the saved sign-in session.", error);
    }
  }

  function canonicalPath(path) {
    const aliases = isLegacyBackend
      ? [
          [/^\/admin\/dashboard(?=\?|$)/, "/dashboard/admin"],
          [/^\/admin\/classes(?=\/|\?|$)/, "/classes"],
          [/^\/admin\/plans(?=\/|\?|$)/, "/plans"],
          [/^\/admin\/members(?=\/|\?|$)/, "/members"],
          [/^\/admin\/subscriptions(?=\/|\?|$)/, "/memberships"],
          [/^\/admin\/staff(?=\/|\?|$)/, "/trainers"]
        ]
      : [
          [/^\/admin\/dashboard(?=\?|$)/, "/dashboard"],
          [/^\/admin\/reports(?=\?|$)/, "/reports"],
          [/^\/admin\/classes(?=\/|\?|$)/, "/classes"],
          [/^\/admin\/plans(?=\/|\?|$)/, "/membership-plans"],
          [/^\/admin\/members(?=\?|$)/, "/members"],
          [/^\/admin\/subscriptions(?=\?|$)/, "/memberships"],
          [/^\/admin\/staff(?=\?|$)/, "/trainers"]
        ];
    for (const [pattern, replacement] of aliases) {
      if (pattern.test(path)) return path.replace(pattern, replacement);
    }
    return path;
  }

  function legacyResponse(route, data) {
    const pathname = route.split("?")[0];
    if (pathname === "/dashboard/admin" && data && typeof data === "object") {
      return {
        activeMembers: Number(data.active_memberships) || 0,
        revenue: Number(data.total_payment_amount) || 0,
        classes: Number(data.total_classes) || 0,
        totalMembers: Number(data.total_members) || 0
      };
    }
    if (pathname === "/classes" && Array.isArray(data)) {
      return {
        classes: data.map(item => {
          const start = String(item.start_time || "");
          const match = start.match(/[T ](\d{1,2}):(\d{2})/);
          const hour = match ? Number(match[1]) : 0;
          const time = match
            ? `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? "PM" : "AM"}`
            : "—";
          return {
            ...item,
            id: String(item.id),
            trainer: item.trainer_name || "Unassigned",
            trainerId: String(item.trainer_id || ""),
            date: start.slice(0, 10),
            time,
            studio: "Main floor",
            type: item.type || "strength"
          };
        })
      };
    }
    if (pathname === "/plans" && Array.isArray(data)) {
      return {
        plans: data.map(item => ({
          ...item,
          id: String(item.id),
          active: item.is_active !== false && item.is_active !== 0 && item.is_active !== "0",
          billingPeriod: [item.duration_value, item.duration_unit].filter(Boolean).join(" ") || "Membership",
          description: item.description || ""
        }))
      };
    }
    if (pathname === "/members" && data && Array.isArray(data.items)) {
      return {
        members: data.items.map(item => ({
          ...item,
          id: String(item.id),
          status: item.is_active === false || item.is_active === 0 || item.is_active === "0" ? "inactive" : "active"
        }))
      };
    }
    if (pathname === "/trainers" && Array.isArray(data)) {
      return {
        staff: data.map(item => ({
          ...item,
          id: String(item.id),
          specialty: item.specialization || "",
          active: item.is_active !== false && item.is_active !== 0 && item.is_active !== "0"
        }))
      };
    }
    return data;
  }

  async function request(path, options = {}) {
    const route = canonicalPath(path);
    const headers = new Headers(options.headers || {});
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    if (options.body && !isFormData && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    const token = getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);

    let response;
    try {
      response = await fetch(`${baseUrl}${route}`, { ...options, headers });
    } catch (cause) {
      const error = new Error("Cannot reach the GymCare API. Check that the server is running and try again.");
      error.cause = cause;
      throw error;
    }

    const text = await response.text();
    let payload = {};
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch (cause) {
        const error = new Error("The GymCare API returned an invalid response.");
        error.cause = cause;
        throw error;
      }
    }
    if (!response.ok || payload.success === false) {
      const error = new Error(payload.message || `Request failed (${response.status}).`);
      error.status = response.status;
      error.errors = payload.errors;
      throw error;
    }
    const data = Object.prototype.hasOwnProperty.call(payload, "data") ? payload.data : payload;
    return isLegacyBackend ? legacyResponse(route, data) : data;
  }

  window.GymCareApi = Object.freeze({ request, getToken, setToken, clearToken, isLegacyBackend });
})();
