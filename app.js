import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY
} from "./supabase-config.js";

/* =========================================================
   JBAD EDITING
   Marketplace frontend
   Customers + Editors + Chat + Deals + Orders
   ========================================================= */

const configured = Boolean(
  SUPABASE_URL &&
  SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes("PASTE_") &&
  !SUPABASE_ANON_KEY.includes("PASTE_")
);

const supabase = configured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const $ = (id) => document.getElementById(id);

let currentUser = null;
let currentProfile = null;
let currentConversation = null;
let messageSubscription = null;
let dealSubscription = null;
let orderSubscription = null;

/* =========================================================
   HELPERS
   ========================================================= */

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

function escapeAttr(value = "") {
  return escapeHtml(value);
}

function safeUrl(value) {
  try {
    const url = new URL(value, window.location.href);

    if (
      url.protocol === "http:" ||
      url.protocol === "https:"
    ) {
      return url.href;
    }

    return "#";
  } catch {
    return "#";
  }
}

function formatDate(value) {
  if (!value) return "";

  return new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function money(value, currency = "GBP") {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency
  }).format(Number(value || 0));
}

function show(element) {
  if (element) {
    element.classList.remove("hidden");
  }
}

function hide(element) {
  if (element) {
    element.classList.add("hidden");
  }
}

function setMessage(id, text, error = false) {
  const element = $(id);

  if (!element) return;

  element.textContent = text;
  element.style.color = error ? "#b42318" : "";
}

async function getSession() {
  if (!supabase) return null;

  const {
    data: { session }
  } = await supabase.auth.getSession();

  return session;
}

async function getCurrentUser() {
  if (!supabase) return null;

  const {
    data: { user }
  } = await supabase.auth.getUser();

  return user;
}

async function loadCurrentProfile() {
  if (!supabase || !currentUser) {
    return null;
  }

  const {
    data,
    error
  } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error) {
    console.error("Profile loading error:", error);
    return null;
  }

  currentProfile = data;
  return data;
}

/* =========================================================
   ADD MARKETPLACE STYLES
   ========================================================= */

function addMarketplaceStyles() {
  if ($("jbadMarketplaceStyles")) return;

  const style = document.createElement("style");

  style.id = "jbadMarketplaceStyles";

  style.textContent = `
    .jbad-marketplace-button {
      margin-top: 12px;
      width: 100%;
    }

    .jbad-dashboard-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 20px;
    }

    .jbad-chat-window {
      display: grid;
      grid-template-columns: 240px 1fr;
      min-height: 520px;
      border: 1px solid #ddd;
      border-radius: 16px;
      overflow: hidden;
      background: #fff;
    }

    .jbad-conversation-list {
      border-right: 1px solid #ddd;
      overflow-y: auto;
      background: #fafafa;
    }

    .jbad-conversation-item {
      width: 100%;
      padding: 15px;
      text-align: left;
      border: 0;
      border-bottom: 1px solid #e5e5e5;
      background: transparent;
      cursor: pointer;
    }

    .jbad-conversation-item:hover,
    .jbad-conversation-item.active {
      background: #eee;
    }

    .jbad-chat-main {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .jbad-chat-header {
      padding: 16px 20px;
      border-bottom: 1px solid #ddd;
      font-weight: 700;
    }

    .jbad-messages {
      flex: 1;
      min-height: 350px;
      max-height: 500px;
      overflow-y: auto;
      padding: 20px;
      background: #f7f7f5;
    }

    .jbad-message {
      max-width: 75%;
      padding: 11px 14px;
      margin-bottom: 10px;
      border-radius: 15px;
      line-height: 1.45;
      word-break: break-word;
    }

    .jbad-message.mine {
      margin-left: auto;
      background: #111;
      color: #fff;
      border-bottom-right-radius: 4px;
    }

    .jbad-message.theirs {
      margin-right: auto;
      background: #fff;
      border: 1px solid #ddd;
      border-bottom-left-radius: 4px;
    }

    .jbad-message-time {
      display: block;
      margin-top: 5px;
      font-size: 11px;
      opacity: .6;
    }

    .jbad-chat-compose {
      display: flex;
      gap: 10px;
      padding: 15px;
      border-top: 1px solid #ddd;
      background: #fff;
    }

    .jbad-chat-compose textarea {
      flex: 1;
      min-height: 48px;
      max-height: 120px;
      resize: vertical;
    }

    .jbad-deal-card,
    .jbad-order-card {
      border: 1px solid #ddd;
      border-radius: 16px;
      padding: 20px;
      margin-bottom: 15px;
      background: #fff;
    }

    .jbad-deal-top,
    .jbad-order-top {
      display: flex;
      justify-content: space-between;
      gap: 15px;
      align-items: flex-start;
    }

    .jbad-status {
      display: inline-block;
      padding: 5px 10px;
      border-radius: 999px;
      background: #eee;
      font-size: 12px;
      font-weight: 700;
    }

    .jbad-status.pending {
      background: #fff1c7;
    }

    .jbad-status.accepted,
    .jbad-status.completed {
      background: #d9f7df;
    }

    .jbad-status.declined,
    .jbad-status.cancelled,
    .jbad-status.refunded {
      background: #ffe0e0;
    }

    .jbad-offer-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin: 15px 0;
    }

    .jbad-offer-stat {
      padding: 12px;
      background: #f5f5f3;
      border-radius: 10px;
    }

    .jbad-offer-stat small {
      display: block;
      color: #777;
      margin-bottom: 3px;
    }

    .jbad-empty {
      padding: 30px;
      text-align: center;
      color: #777;
    }

    .jbad-dashboard-nav {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 20px;
    }

    .jbad-tab {
      border: 1px solid #ccc;
      background: #fff;
      padding: 9px 13px;
      border-radius: 999px;
      cursor: pointer;
    }

    .jbad-tab.active {
      background: #111;
      color: #fff;
      border-color: #111;
    }

    .jbad-editor-profile {
      border: 1px solid #ddd;
      border-radius: 16px;
      padding: 20px;
      background: #fff;
    }

    .jbad-editor-avatar {
      width: 55px;
      height: 55px;
      border-radius: 50%;
      background: #111;
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      overflow: hidden;
      margin-bottom: 14px;
    }

    .jbad-editor-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    @media (max-width: 750px) {
      .jbad-chat-window {
        grid-template-columns: 1fr;
      }

      .jbad-conversation-list {
        max-height: 180px;
        border-right: 0;
        border-bottom: 1px solid #ddd;
      }

      .jbad-offer-grid {
        grid-template-columns: 1fr;
      }

      .jbad-message {
        max-width: 90%;
      }
    }
  `;

  document.head.appendChild(style);
}

/* =========================================================
   MARKETPLACE MODALS
   ========================================================= */

function createMarketplaceModals() {
  if ($("jbadMarketplaceRoot")) return;

  const root = document.createElement("div");

  root.id = "jbadMarketplaceRoot";

  root.innerHTML = `
    <div
      id="jbadAuthModal"
      class="modal hidden"
      role="dialog"
      aria-modal="true"
    >
      <div class="modal-card">

        <button
          class="close-button"
          id="jbadCloseAuth"
          type="button"
        >
          ×
        </button>

        <p class="eyebrow">
          JBAD ACCOUNT
        </p>

        <h2 id="jbadAuthTitle">
          Create an account
        </h2>

        <p
          id="jbadAuthHint"
          class="muted"
        >
          Create a free Jbad account.
        </p>

        <form id="jbadAuthForm">

          <label>
            Email
            <input
              id="jbadAuthEmail"
              type="email"
              required
              autocomplete="email"
            >
          </label>

          <label>
            Password
            <input
              id="jbadAuthPassword"
              type="password"
              minlength="6"
              required
              autocomplete="new-password"
            >
          </label>

          <div id="jbadSignupFields">

            <label>
              Account type

              <select
                id="jbadAccountRole"
                style="
                  width:100%;
                  padding:12px;
                  border:1px solid #ccc;
                  border-radius:8px;
                "
              >
                <option value="customer">
                  Customer — I want to hire an editor
                </option>

                <option value="editor">
                  Editor — I want to offer editing
                </option>
              </select>
            </label>

            <label>
              Display name
              <input
                id="jbadAuthName"
                maxlength="80"
                required
              >
            </label>

            <label id="jbadSpecialityField">
              Editing speciality
              <input
                id="jbadAuthSpeciality"
                maxlength="120"
                placeholder="Video editing, thumbnails..."
              >
            </label>

          </div>

          <button
            class="button primary full"
            type="submit"
            id="jbadAuthSubmit"
          >
            Create account
          </button>

        </form>

        <button
          class="text-button"
          id="jbadAuthSwitch"
          type="button"
        >
          Already have an account? Log in
        </button>

        <p
          id="jbadAuthMessage"
          class="form-message"
        ></p>

      </div>
    </div>

    <div
      id="jbadChatModal"
      class="modal hidden"
      role="dialog"
      aria-modal="true"
    >
      <div class="modal-card wide">

        <button
          class="close-button"
          id="jbadCloseChat"
          type="button"
        >
          ×
        </button>

        <p class="eyebrow">
          JBAD MESSAGES
        </p>

        <h2>
          Messages
        </h2>

        <div
          id="jbadChatWindow"
          class="jbad-chat-window"
        >
          <div
            id="jbadConversationList"
            class="jbad-conversation-list"
          >
            <div class="jbad-empty">
              Loading conversations...
            </div>
          </div>

          <div class="jbad-chat-main">

            <div
              id="jbadChatHeader"
              class="jbad-chat-header"
            >
              Select a conversation
            </div>

            <div
              id="jbadMessages"
              class="jbad-messages"
            >
              <div class="jbad-empty">
                Choose a conversation to start chatting.
              </div>
            </div>

            <form
              id="jbadMessageForm"
              class="jbad-chat-compose"
            >

              <textarea
                id="jbadMessageInput"
                placeholder="Write a message..."
                maxlength="2000"
                required
              ></textarea>

              <button
                class="button primary"
                type="submit"
              >
                Send
              </button>

            </form>

          </div>
        </div>

      </div>
    </div>

    <div
      id="jbadDashboardModal"
      class="modal hidden"
      role="dialog"
      aria-modal="true"
    >
      <div class="modal-card wide">

        <button
          class="close-button"
          id="jbadCloseDashboard"
          type="button"
        >
          ×
        </button>

        <p class="eyebrow">
          JBAD DASHBOARD
        </p>

        <h2 id="jbadDashboardTitle">
          Your account
        </h2>

        <div
          id="jbadDashboardNav"
          class="jbad-dashboard-nav"
        ></div>

        <div id="jbadDashboardContent"></div>

      </div>
    </div>

    <div
      id="jbadDealModal"
      class="modal hidden"
      role="dialog"
      aria-modal="true"
    >
      <div class="modal-card">

        <button
          class="close-button"
          id="jbadCloseDeal"
          type="button"
        >
          ×
        </button>

        <p class="eyebrow">
          SEND A DEAL
        </p>

        <h2>
          Create an offer
        </h2>

        <form id="jbadDealForm">

          <input
            id="jbadDealConversation"
            type="hidden"
          >

          <label>
            Project title
            <input
              id="jbadDealTitle"
              maxlength="100"
              required
              placeholder="YouTube video edit"
            >
          </label>

          <label>
            Description
            <textarea
              id="jbadDealDescription"
              maxlength="1000"
              required
              placeholder="Explain what is included..."
            ></textarea>
          </label>

          <label>
            Price (£)
            <input
              id="jbadDealPrice"
              type="number"
              min="1"
              max="10000"
              step="0.01"
              required
            >
          </label>

          <label>
            Delivery time (days)
            <input
              id="jbadDealDays"
              type="number"
              min="1"
              max="365"
              required
            >
          </label>

          <label>
            Revisions
            <input
              id="jbadDealRevisions"
              type="number"
              min="0"
              max="20"
              value="1"
              required
            >
          </label>

          <button
            class="button primary full"
            type="submit"
          >
            Send deal
          </button>

        </form>

        <p
          id="jbadDealMessage"
          class="form-message"
        ></p>

      </div>
    </div>
  `;

  document.body.appendChild(root);

  $("jbadCloseAuth").onclick = () =>
    hide($("jbadAuthModal"));

  $("jbadCloseChat").onclick = () =>
    closeChat();

  $("jbadCloseDashboard").onclick = () =>
    hide($("jbadDashboardModal"));

  $("jbadCloseDeal").onclick = () =>
    hide($("jbadDealModal"));

  $("jbadAuthSwitch").onclick = () => {
    marketplaceAuthMode =
      marketplaceAuthMode === "login"
        ? "signup"
        : "login";

    updateMarketplaceAuthUI();
  };

  $("jbadAccountRole").onchange = () => {
    updateMarketplaceAuthUI();
  };

  $("jbadAuthForm").onsubmit = handleMarketplaceAuth;

  $("jbadMessageForm").onsubmit = sendMessage;

  $("jbadDealForm").onsubmit = createDeal;
}

let marketplaceAuthMode = "signup";
let marketplaceAuthAfterLogin = null;

function updateMarketplaceAuthUI() {
  const signup =
    marketplaceAuthMode === "signup";

  $("jbadAuthTitle").textContent =
    signup
      ? "Create an account"
      : "Log in";

  $("jbadAuthHint").textContent =
    signup
      ? "Create a free Jbad account."
      : "Log in to message editors and manage your projects.";

  $("jbadSignupFields").classList.toggle(
    "hidden",
    !signup
  );

  $("jbadAuthSubmit").textContent =
    signup
      ? "Create account"
      : "Log in";

  $("jbadAuthSwitch").textContent =
    signup
      ? "Already have an account? Log in"
      : "Need an account? Sign up";

if (signup) {
  const role =
    $("jbadAccountRole").value;

  $("jbadSpecialityField").classList.toggle(
    "hidden",
    role !== "editor"
  );
}

const nameField = $("jbadAuthName");
const specialityField = $("jbadAuthSpeciality");

if (nameField) {
  nameField.required = signup;
}

if (specialityField) {
  specialityField.required = signup;
}
}

function openMarketplaceAuth(
  mode = "signup",
  afterLogin = null
) {
  marketplaceAuthMode = mode;
  marketplaceAuthAfterLogin = afterLogin;

  updateMarketplaceAuthUI();

  $("jbadAuthMessage").textContent = "";

  show($("jbadAuthModal"));
}

async function handleMarketplaceAuth(event) {
  event.preventDefault();

  if (!supabase) {
    setMessage(
      "jbadAuthMessage",
      "Supabase is not connected.",
      true
    );
    return;
  }

  const email =
    $("jbadAuthEmail").value.trim();

  const password =
    $("jbadAuthPassword").value;

  if (marketplaceAuthMode === "login") {
    setMessage(
      "jbadAuthMessage",
      "Logging in..."
    );

    const {
      error
    } =
      await supabase.auth.signInWithPassword({
        email,
        password
      });

    if (error) {
      setMessage(
        "jbadAuthMessage",
        error.message,
        true
      );
      return;
    }

    hide($("jbadAuthModal"));

    await refreshUser();

    if (marketplaceAuthAfterLogin) {
      const callback =
        marketplaceAuthAfterLogin;

      marketplaceAuthAfterLogin = null;

      await callback();
    }

    return;
  }

  const role =
    $("jbadAccountRole").value;

  const displayName =
    $("jbadAuthName").value.trim();

  const speciality =
    $("jbadAuthSpeciality").value.trim();

  setMessage(
    "jbadAuthMessage",
    "Creating account..."
  );

  const {
    data,
    error
  } =
    await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name:
            displayName || "Jbad User",

          speciality:
            speciality ||
            "Video & Photo Editor",

          role
        }
      }
    });

  if (error) {
    setMessage(
      "jbadAuthMessage",
      error.message,
      true
    );
    return;
  }

  if (!data.session) {
    setMessage(
      "jbadAuthMessage",
      "Account created. Check your email to confirm your account, then log in."
    );

    return;
  }

  hide($("jbadAuthModal"));

  await refreshUser();

  if (marketplaceAuthAfterLogin) {
    const callback =
      marketplaceAuthAfterLogin;

    marketplaceAuthAfterLogin = null;

    await callback();
  }
}

/* =========================================================
   USER / AUTH
   ========================================================= */

async function refreshUser() {
  currentUser =
    await getCurrentUser();

  if (currentUser) {
    await loadCurrentProfile();
  } else {
    currentProfile = null;
  }

  updateMainAuthButton();
}

function updateMainAuthButton() {
  const button =
    $("authButton");

  if (!button) return;

  if (!currentUser) {
    button.textContent =
      "Account";
    return;
  }

  button.textContent =
    currentProfile?.role === "editor"
      ? "Editor dashboard"
      : "My account";
}

/* =========================================================
   MAIN AUTH BUTTON
   ========================================================= */

function setupMainAuthButton() {
  const button =
    $("authButton");

  if (!button) return;

  button.onclick = async () => {
    if (!configured) {
      alert(
        "Supabase is not connected."
      );

      return;
    }

    if (!currentUser) {
      openMarketplaceAuth(
        "signup"
      );

      return;
    }

    await openDashboard();
  };
}

/* =========================================================
   EDITOR DIRECTORY
   ========================================================= */

async function loadEditors() {
  const grid =
    $("editorsGrid");

  if (!grid) return;

  if (!configured) {
    grid.innerHTML = `
      <div class="empty-state">
        Supabase is not connected yet.
      </div>
    `;

    return;
  }

  const {
    data,
    error
  } =
    await supabase
      .from("profiles")
      .select("*")
      .eq("role", "editor")
      .order("created_at", {
        ascending: false
      });

  if (error) {
    console.error(
      "Editor loading error:",
      error
    );

    grid.innerHTML = `
      <div class="empty-state">
        ${escapeHtml(error.message)}
      </div>
    `;

    return;
  }

  if (!data?.length) {
    grid.innerHTML = `
      <div class="empty-state">
        No editors have joined yet.
      </div>
    `;

    return;
  }

  grid.innerHTML =
    data.map(renderEditorCard).join("");
}

function renderEditorCard(editor) {
  const initials =
    (editor.display_name || "J")
      .slice(0, 1)
      .toUpperCase();

  const avatar =
    editor.avatar_url
      ? `
        <img
          src="${safeUrl(editor.avatar_url)}"
          alt=""
        >
      `
      : escapeHtml(initials);

  return `
    <article class="editor-card jbad-editor-profile">

      <div class="jbad-editor-avatar">
        ${avatar}
      </div>

      <h3>
        ${escapeHtml(
          editor.display_name ||
          "Jbad Editor"
        )}
      </h3>

      <p>
        ${escapeHtml(
          editor.speciality ||
          "Video & Photo Editor"
        )}
      </p>

      ${
        editor.bio
          ? `
            <p class="small">
              ${escapeHtml(
                editor.bio
              )}
            </p>
          `
          : ""
      }

      ${
        editor.website_url
          ? `
            <a
              class="small"
              href="${safeUrl(
                editor.website_url
              )}"
              target="_blank"
              rel="noopener"
            >
              Portfolio ↗
            </a>
          `
          : ""
      }

      <button
        class="button primary jbad-marketplace-button"
        data-message-editor="${escapeAttr(
          editor.id
        )}"
      >
        Message editor
      </button>

    </article>
  `;
}

function setupEditorMessageButtons() {
  document
    .querySelectorAll(
      "[data-message-editor]"
    )
    .forEach((button) => {
      button.onclick = () => {
        const editorId =
          button.dataset.messageEditor;

        startConversationWithEditor(
          editorId
        );
      };
    });
}

async function startConversationWithEditor(
  editorId
) {
  if (!currentUser) {
    openMarketplaceAuth(
      "signup",
      () =>
        startConversationWithEditor(
          editorId
        )
    );

    return;
  }

  if (
    currentProfile?.role ===
    "editor"
  ) {
    alert(
      "Editors cannot start customer conversations from an editor account. Use a customer account to hire an editor."
    );

    return;
  }

  if (
    currentUser.id ===
    editorId
  ) {
    return;
  }

  const {
    data: existing,
    error: existingError
  } =
    await supabase
      .from("conversations")
      .select("*")
      .eq("customer_id", currentUser.id)
      .eq("editor_id", editorId)
      .maybeSingle();

  if (existingError) {
    alert(existingError.message);
    return;
  }

  let conversation =
    existing;

  if (!conversation) {
    const {
      data,
      error
    } =
      await supabase
        .from("conversations")
        .insert({
          customer_id:
            currentUser.id,
          editor_id:
            editorId
        })
        .select()
        .single();

    if (error) {
      alert(error.message);
      return;
    }

    conversation = data;
  }

  await openChat(
    conversation.id
  );
}

/* =========================================================
   PUBLIC PORTFOLIO
   ========================================================= */

async function loadPortfolio() {
  const grid =
    $("featuredGrid");

  if (!grid) return;

  if (!configured) {
    grid.innerHTML = `
      <div class="empty-state">
        Supabase is not connected yet.
      </div>
    `;

    return;
  }

  const {
    data,
    error
  } =
    await supabase
      .from("editor_posts")
      .select(`
        *,
        profiles(
          display_name,
          speciality
        )
      `)
      .order("created_at", {
        ascending: false
      });

  if (error) {
    console.error(
      "Portfolio loading error:",
      error
    );

    grid.innerHTML = `
      <div class="empty-state">
        ${escapeHtml(error.message)}
      </div>
    `;

    return;
  }

  if (!data?.length) {
    grid.innerHTML = `
      <div class="empty-state">
        No showcase work has been posted yet.
      </div>
    `;

    return;
  }

  grid.innerHTML =
    data.map(renderPortfolioCard).join("");
}

function renderPortfolioCard(post) {
  const editor =
    post.profiles?.display_name ||
    "Jbad Editor";

  const media =
    post.media_type === "video"
      ? `
        <video
          src="${safeUrl(
            post.media_url
          )}"
          controls
          preload="metadata"
        ></video>
      `
      : `
        <img
          src="${safeUrl(
            post.media_url
          )}"
          alt="${escapeAttr(
            post.title
          )}"
          loading="lazy"
        >
      `;

  return `
    <article class="work-card">

      <div class="work-media">
        ${media}
      </div>

      <div class="work-info">

        <h3>
          ${escapeHtml(
            post.title
          )}
        </h3>

        <p>
          ${escapeHtml(
            editor
          )}
        </p>

        ${
          post.description
            ? `
              <p class="small">
                ${escapeHtml(
                  post.description
                )}
              </p>
            `
            : ""
        }

      </div>

    </article>
  `;
}

/* =========================================================
   CHAT
   ========================================================= */

async function openChat(
  conversationId
) {
  if (!currentUser) {
    openMarketplaceAuth(
      "login"
    );

    return;
  }

  currentConversation =
    conversationId;

  show($("jbadChatModal"));

  await loadConversations();

  await loadConversationMessages(
    conversationId
  );

  subscribeToMessages();

  await loadConversationHeader(
    conversationId
  );
}

function closeChat() {
  hide($("jbadChatModal"));

  currentConversation = null;

  if (messageSubscription) {
    supabase.removeChannel(
      messageSubscription
    );

    messageSubscription = null;
  }
}

async function loadConversations() {
  const list =
    $("jbadConversationList");

  if (!list || !currentUser) {
    return;
  }

  const {
    data,
    error
  } =
    await supabase
      .from("conversations")
      .select("*")
      .or(
        `customer_id.eq.${currentUser.id},editor_id.eq.${currentUser.id}`
      )
      .order("updated_at", {
        ascending: false
      });

  if (error) {
    list.innerHTML = `
      <div class="jbad-empty">
        ${escapeHtml(
          error.message
        )}
      </div>
    `;

    return;
  }

  if (!data?.length) {
    list.innerHTML = `
      <div class="jbad-empty">
        No conversations yet.
      </div>
    `;

    return;
  }

  const otherIds =
    data.map((conversation) =>
      conversation.customer_id ===
      currentUser.id
        ? conversation.editor_id
        : conversation.customer_id
    );

  const {
    data: profiles
  } =
    await supabase
      .from("profiles")
      .select(
        "id,display_name,speciality"
      )
      .in(
        "id",
        otherIds
      );

  const profileMap =
    new Map(
      (profiles || []).map(
        (profile) => [
          profile.id,
          profile
        ]
      )
    );

  list.innerHTML =
    data.map((conversation) => {

      const otherId =
        conversation.customer_id ===
        currentUser.id
          ? conversation.editor_id
          : conversation.customer_id;

      const profile =
        profileMap.get(
          otherId
        );

      const active =
        currentConversation ===
        conversation.id;

      return `
        <button
          class="jbad-conversation-item ${
            active ? "active" : ""
          }"
          data-conversation-id="${escapeAttr(
            conversation.id
          )}"
        >

          <strong>
            ${escapeHtml(
              profile?.display_name ||
              "Jbad User"
            )}
          </strong>

          <br>

          <small>
            ${escapeHtml(
              profile?.speciality ||
              "Jbad account"
            )}
          </small>

        </button>
      `;
    }).join("");

  document
    .querySelectorAll(
      "[data-conversation-id]"
    )
    .forEach((button) => {

      button.onclick = async () => {

        const id =
          button.dataset
            .conversationId;

        currentConversation =
          id;

        await loadConversations();

        await loadConversationMessages(
          id
        );

        await loadConversationHeader(
          id
        );
      };

    });
}

async function loadConversationHeader(
  conversationId
) {
  const {
    data: conversation,
    error
  } =
    await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .single();

  if (error) {
    console.error(error);
    return;
  }

  const otherId =
    conversation.customer_id ===
    currentUser.id
      ? conversation.editor_id
      : conversation.customer_id;

  const {
    data: profile
  } =
    await supabase
      .from("profiles")
      .select(
        "display_name,speciality,role"
      )
      .eq("id", otherId)
      .maybeSingle();

  $("jbadChatHeader").innerHTML = `
    <div>
      ${escapeHtml(
        profile?.display_name ||
        "Jbad User"
      )}
    </div>

    <small style="font-weight:400;color:#777">
      ${escapeHtml(
        profile?.speciality ||
        profile?.role ||
        ""
      )}
    </small>
  `;
}

async function loadConversationMessages(
  conversationId
) {
  const box =
    $("jbadMessages");

  if (!box) return;

  const {
    data,
    error
  } =
    await supabase
      .from("messages")
      .select("*")
      .eq(
        "conversation_id",
        conversationId
      )
      .order("created_at", {
        ascending: true
      });

  if (error) {
    box.innerHTML = `
      <div class="jbad-empty">
        ${escapeHtml(
          error.message
        )}
      </div>
    `;

    return;
  }

  if (!data?.length) {
    box.innerHTML = `
      <div class="jbad-empty">
        No messages yet. Start the conversation.
      </div>
    `;

    return;
  }

  box.innerHTML =
    data.map(renderMessage).join("");

  scrollMessagesToBottom();
}

function renderMessage(message) {
  const mine =
    message.sender_id ===
    currentUser.id;

  return `
    <div
      class="jbad-message ${
        mine
          ? "mine"
          : "theirs"
      }"
    >

      ${escapeHtml(
        message.message
      )}

      <span
        class="jbad-message-time"
      >
        ${formatDate(
          message.created_at
        )}
      </span>

    </div>
  `;
}

function scrollMessagesToBottom() {
  const box =
    $("jbadMessages");

  if (!box) return;

  box.scrollTop =
    box.scrollHeight;
}

async function sendMessage(event) {
  event.preventDefault();

  if (
    !currentUser ||
    !currentConversation
  ) {
    return;
  }

  const input =
    $("jbadMessageInput");

  const text =
    input.value.trim();

  if (!text) return;

  input.disabled = true;

  const {
    error
  } =
    await supabase
      .from("messages")
      .insert({
        conversation_id:
          currentConversation,

        sender_id:
          currentUser.id,

        message:
          text
      });

  input.disabled = false;

  if (error) {
    alert(error.message);
    return;
  }

  input.value = "";

  await loadConversationMessages(
    currentConversation
  );

  await loadConversations();
}

function subscribeToMessages() {
  if (!supabase) return;

  if (messageSubscription) {
    supabase.removeChannel(
      messageSubscription
    );
  }

  messageSubscription =
    supabase
      .channel(
        "jbad-messages-" +
        currentUser.id
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages"
        },
        async (payload) => {

          if (
            currentConversation &&
            payload.new
              .conversation_id ===
              currentConversation
          ) {
            await loadConversationMessages(
              currentConversation
            );
          }

          await loadConversations();
        }
      )
      .subscribe();
}

/* =========================================================
   DEALS
   ========================================================= */

async function openDealForm(
  conversationId
) {
  if (!currentUser) return;

  if (
    currentProfile?.role !==
    "editor"
  ) {
    alert(
      "Only editors can send deals."
    );

    return;
  }

  $("jbadDealConversation")
    .value =
    conversationId;

  $("jbadDealForm")
    .reset();

  $("jbadDealConversation")
    .value =
    conversationId;

  $("jbadDealMessage")
    .textContent = "";

  show($("jbadDealModal"));
}

async function createDeal(event) {
  event.preventDefault();

  if (
    !currentUser ||
    currentProfile?.role !==
      "editor"
  ) {
    return;
  }

  const conversationId =
    $("jbadDealConversation")
      .value;

  const {
    data: conversation,
    error:
      conversationError
  } =
    await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .single();

  if (conversationError) {
    setMessage(
      "jbadDealMessage",
      conversationError.message,
      true
    );

    return;
  }

  const title =
    $("jbadDealTitle")
      .value.trim();

  const description =
    $("jbadDealDescription")
      .value.trim();

  const price =
    Number(
      $("jbadDealPrice")
        .value
    );

  const days =
    Number(
      $("jbadDealDays")
        .value
    );

  const revisions =
    Number(
      $("jbadDealRevisions")
        .value
    );

  if (
    !Number.isFinite(price) ||
    price <= 0
  ) {
    setMessage(
      "jbadDealMessage",
      "Enter a valid price.",
      true
    );

    return;
  }

  setMessage(
    "jbadDealMessage",
    "Sending deal..."
  );

  const {
    error
  } =
    await supabase
      .from("deals")
      .insert({
        conversation_id:
          conversationId,

        customer_id:
          conversation.customer_id,

        editor_id:
          currentUser.id,

        title,

        description,

        price,

        currency:
          "GBP",

        delivery_days:
          days,

        revisions,

        status:
          "pending"
      });

  if (error) {
    setMessage(
      "jbadDealMessage",
      error.message,
      true
    );

    return;
  }

  hide($("jbadDealModal"));

  await loadDeals();

  alert(
    "Deal sent to the customer."
  );
}

async function loadDeals() {
  const box =
    $("jbadDealsContent");

  if (!box || !currentUser) {
    return;
  }

  const {
    data,
    error
  } =
    await supabase
      .from("deals")
      .select("*")
      .or(
        `customer_id.eq.${currentUser.id},editor_id.eq.${currentUser.id}`
      )
      .order("created_at", {
        ascending: false
      });

  if (error) {
    box.innerHTML = `
      <div class="jbad-empty">
        ${escapeHtml(
          error.message
        )}
      </div>
    `;

    return;
  }

  if (!data?.length) {
    box.innerHTML = `
      <div class="jbad-empty">
        No deals yet.
      </div>
    `;

    return;
  }

  box.innerHTML =
    data.map(renderDeal).join("");

  document
    .querySelectorAll(
      "[data-accept-deal]"
    )
    .forEach((button) => {

      button.onclick = async () => {

        await acceptDeal(
          button.dataset
            .acceptDeal
        );

      };

    });

  document
    .querySelectorAll(
      "[data-decline-deal]"
    )
    .forEach((button) => {

      button.onclick = async () => {

        await updateDealStatus(
          button.dataset
            .declineDeal,
          "declined"
        );

      };

    });
}

function renderDeal(deal) {
  const isCustomer =
    deal.customer_id ===
    currentUser.id;

  return `
    <article
      class="jbad-deal-card"
    >

      <div
        class="jbad-deal-top"
      >

        <div>
          <h3>
            ${escapeHtml(
              deal.title
            )}
          </h3>

          <p>
            ${escapeHtml(
              deal.description ||
              ""
            )}
          </p>
        </div>

        <span
          class="jbad-status ${
            escapeAttr(
              deal.status
            )
          }"
        >
          ${escapeHtml(
            deal.status
          )}
        </span>

      </div>

      <div
        class="jbad-offer-grid"
      >

        <div
          class="jbad-offer-stat"
        >
          <small>
            Price
          </small>

          <strong>
            ${money(
              deal.price,
              deal.currency
            )}
          </strong>
        </div>

        <div
          class="jbad-offer-stat"
        >
          <small>
            Delivery
          </small>

          <strong>
            ${escapeHtml(
              String(
                deal.delivery_days
              )
            )} days
          </strong>
        </div>

        <div
          class="jbad-offer-stat"
        >
          <small>
            Revisions
          </small>

          <strong>
            ${escapeHtml(
              String(
                deal.revisions
              )
            )}
          </strong>
        </div>

      </div>

      <small>
        Created ${formatDate(
          deal.created_at
        )}
      </small>

      ${
        isCustomer &&
        deal.status ===
          "pending"
          ? `
            <div
              class="jbad-dashboard-actions"
            >

              <button
                class="button primary"
                data-accept-deal="${escapeAttr(
                  deal.id
                )}"
              >
                Accept deal
              </button>

              <button
                class="button secondary"
                data-decline-deal="${escapeAttr(
                  deal.id
                )}"
              >
                Decline
              </button>

            </div>
          `
          : ""
      }

    </article>
  `;
}

async function acceptDeal(
  dealId
) {
  if (
    !currentUser ||
    currentProfile?.role !==
      "customer"
  ) {
    return;
  }

  const confirmed =
    confirm(
      "Accept this deal? An order will be created and will be ready for payment."
    );

  if (!confirmed) return;

  const {
    data: orderId,
    error
  } =
    await supabase.rpc(
      "accept_jbad_deal",
      {
        p_deal_id:
          dealId
      }
    );

  if (error) {
    alert(error.message);
    return;
  }

  await loadDeals();
  await loadOrders();

  alert(
    "Deal accepted. Your order has been created."
  );

  console.log(
    "Created order:",
    orderId
  );
}

async function updateDealStatus(
  dealId,
  status
) {
  const {
    error
  } =
    await supabase
      .from("deals")
      .update({
        status,
        updated_at:
          new Date().toISOString()
      })
      .eq("id", dealId);

  if (error) {
    alert(error.message);
    return;
  }

  await loadDeals();
}

/* =========================================================
   ORDERS
   ========================================================= */

async function loadOrders() {
  const box =
    $("jbadOrdersContent");

  if (!box || !currentUser) {
    return;
  }

  const {
    data,
    error
  } =
    await supabase
      .from("orders")
      .select("*")
      .or(
        `customer_id.eq.${currentUser.id},editor_id.eq.${currentUser.id}`
      )
      .order("created_at", {
        ascending: false
      });

  if (error) {
    box.innerHTML = `
      <div class="jbad-empty">
        ${escapeHtml(
          error.message
        )}
      </div>
    `;

    return;
  }

  if (!data?.length) {
    box.innerHTML = `
      <div class="jbad-empty">
        No orders yet.
      </div>
    `;

    return;
  }

  box.innerHTML =
    data.map(renderOrder).join("");

  document
    .querySelectorAll(
      "[data-order-status]"
    )
    .forEach((select) => {

      select.onchange = async () => {

        await updateOrderStatus(
          select.dataset
            .orderId,
          select.value
        );

      };

    });
}

function renderOrder(order) {
  const editor =
    order.editor_id ===
    currentUser.id;

  return `
    <article
      class="jbad-order-card"
    >

      <div
        class="jbad-order-top"
      >

        <div>
          <h3>
            Order
            #${escapeHtml(
              order.id.slice(
                0,
                8
              )
            )}
          </h3>

          <p>
            Agreed price:
            <strong>
              ${money(
                order.price,
                order.currency
              )}
            </strong>
          </p>
        </div>

        <span
          class="jbad-status ${
            escapeAttr(
              order.status
            )
          }"
        >
          ${escapeHtml(
            order.status
          )}
        </span>

      </div>

      <p>
        Created
        ${formatDate(
          order.created_at
        )}
      </p>

      ${
        editor &&
        [
          "paid",
          "in_progress",
          "delivered"
        ].includes(
          order.status
        )
          ? `
            <label>
              Update order status

              <select
                data-order-id="${escapeAttr(
                  order.id
                )}"
                data-order-status
                style="
                  width:100%;
                  margin-top:8px;
                  padding:10px;
                  border:1px solid #ccc;
                  border-radius:8px;
                "
              >

                <option
                  value="paid"
                  ${
                    order.status ===
                    "paid"
                      ? "selected"
                      : ""
                  }
                >
                  Paid
                </option>

                <option
                  value="in_progress"
                  ${
                    order.status ===
                    "in_progress"
                      ? "selected"
                      : ""
                  }
                >
                  In progress
                </option>

                <option
                  value="delivered"
                  ${
                    order.status ===
                    "delivered"
                      ? "selected"
                      : ""
                  }
                >
                  Delivered
                </option>

              </select>
            </label>
          `
          : ""
      }

      ${
        order.status ===
        "awaiting_payment"
          ? `
            <div
              style="
                margin-top:15px;
                padding:15px;
                background:#fff8e6;
                border-radius:10px;
              "
            >
              <strong>
                Payment not connected to this order yet.
              </strong>

              <p>
                The deal is accepted. Stripe can be connected to this order workflow next.
              </p>
            </div>
          `
          : ""
      }

    </article>
  `;
}

async function updateOrderStatus(
  orderId,
  status
) {
  const {
    error
  } =
    await supabase
      .from("orders")
      .update({
        status,
        updated_at:
          new Date().toISOString()
      })
      .eq("id", orderId);

  if (error) {
    alert(error.message);
    return;
  }

  await loadOrders();
}

/* =========================================================
   DASHBOARD
   ========================================================= */

async function openDashboard() {
  if (!currentUser) {
    openMarketplaceAuth(
      "login",
      openDashboard
    );

    return;
  }

  await loadCurrentProfile();

  show(
    $("jbadDashboardModal")
  );

  renderDashboardNavigation();

  await showDashboardTab(
    "overview"
  );
}

function renderDashboardNavigation() {
  const nav =
    $("jbadDashboardNav");

  const isEditor =
    currentProfile?.role ===
    "editor";

  nav.innerHTML = `
    <button
      class="jbad-tab active"
      data-dashboard-tab="overview"
    >
      Overview
    </button>

    <button
      class="jbad-tab"
      data-dashboard-tab="messages"
    >
      Messages
    </button>

    <button
      class="jbad-tab"
      data-dashboard-tab="deals"
    >
      Deals
    </button>

    <button
      class="jbad-tab"
      data-dashboard-tab="orders"
    >
      Orders
    </button>

    ${
      isEditor
        ? `
          <button
            class="jbad-tab"
            data-dashboard-tab="profile"
          >
            Editor profile
          </button>

          <button
            class="jbad-tab"
            data-dashboard-tab="portfolio"
          >
            Portfolio
          </button>
        `
        : ""
    }

    <button
      class="jbad-tab"
      data-dashboard-tab="logout"
    >
      Log out
    </button>
  `;

  nav
    .querySelectorAll(
      "[data-dashboard-tab]"
    )
    .forEach((button) => {

      button.onclick = async () => {

        const tab =
          button.dataset
            .dashboardTab;

        if (
          tab ===
          "logout"
        ) {
          await supabase.auth.signOut();

          hide(
            $("jbadDashboardModal")
          );

          await refreshUser();

          return;
        }

        nav
          .querySelectorAll(
            ".jbad-tab"
          )
          .forEach(
            (item) =>
              item.classList.remove(
                "active"
              )
          );

        button.classList.add(
          "active"
        );

        await showDashboardTab(
          tab
        );
      };

    });
}

async function showDashboardTab(
  tab
) {
  const content =
    $("jbadDashboardContent");

  if (!content) return;

  if (tab === "overview") {
    content.innerHTML = `
      <div class="jbad-deal-card">

        <h3>
          Welcome to Jbad.
        </h3>

        <p>
          ${
            currentProfile?.role ===
            "editor"
              ? "Manage your editor profile, talk to customers, send deals and manage orders."
              : "Find editors, message them, agree a price and manage your projects."
          }
        </p>

        <div
          class="jbad-dashboard-actions"
        >

          <button
            class="button primary"
            id="overviewMessages"
          >
            Open messages
          </button>

          <button
            class="button secondary"
            id="overviewOrders"
          >
            View orders
          </button>

        </div>

      </div>
    `;

    $("overviewMessages").onclick =
      () =>
        showDashboardTab(
          "messages"
        );

    $("overviewOrders").onclick =
      () =>
        showDashboardTab(
          "orders"
        );

    return;
  }

  if (tab === "messages") {
    content.innerHTML = `
      <div
        class="jbad-deal-card"
      >

        <h3>
          Messages
        </h3>

        <p>
          Open your conversations below.
        </p>

        <button
          class="button primary"
          id="dashboardOpenChat"
        >
          Open messages
        </button>

      </div>
    `;

    $("dashboardOpenChat").onclick =
      async () => {

        hide(
          $("jbadDashboardModal")
        );

        show(
          $("jbadChatModal")
        );

        await loadConversations();

        subscribeToMessages();
      };

    return;
  }

  if (tab === "deals") {
    content.innerHTML = `
      <div id="jbadDealsContent">
        Loading deals...
      </div>
    `;

    await loadDeals();

    return;
  }

  if (tab === "orders") {
    content.innerHTML = `
      <div id="jbadOrdersContent">
        Loading orders...
      </div>
    `;

    await loadOrders();

    return;
  }

  if (tab === "profile") {
    await renderEditorProfileTab();
    return;
  }

  if (tab === "portfolio") {
    await renderEditorPortfolioTab();
    return;
  }
}

/* =========================================================
   EDITOR PROFILE
   ========================================================= */

async function renderEditorProfileTab() {
  const content =
    $("jbadDashboardContent");

  content.innerHTML = `
    <form
      id="jbadEditorProfileForm"
      class="dashboard-grid"
    >

      <label>
        Display name

        <input
          id="jbadProfileName"
          maxlength="80"
          value="${escapeAttr(
            currentProfile?.display_name ||
            ""
          )}"
          required
        >
      </label>

      <label>
        Speciality

        <input
          id="jbadProfileSpeciality"
          maxlength="120"
          value="${escapeAttr(
            currentProfile?.speciality ||
            ""
          )}"
          required
        >
      </label>

      <label class="full-row">
        Bio

        <textarea
          id="jbadProfileBio"
          maxlength="500"
        >${escapeHtml(
          currentProfile?.bio ||
          ""
        )}</textarea>
      </label>

      <label>
        Portfolio URL

        <input
          id="jbadProfileWebsite"
          type="url"
          value="${escapeAttr(
            currentProfile?.website_url ||
            ""
          )}"
          placeholder="https://..."
        >
      </label>

      <label>
        Avatar URL

        <input
          id="jbadProfileAvatar"
          type="url"
          value="${escapeAttr(
            currentProfile?.avatar_url ||
            ""
          )}"
          placeholder="https://..."
        >
      </label>

      <button
        class="button primary"
        type="submit"
      >
        Save profile
      </button>

    </form>

    <p
      id="jbadProfileMessage"
      class="form-message"
    ></p>
  `;

  $("jbadEditorProfileForm")
    .onsubmit =
    async (event) => {

      event.preventDefault();

      const {
        error
      } =
        await supabase
          .from("profiles")
          .update({
            display_name:
              $("jbadProfileName")
                .value.trim(),

            speciality:
              $("jbadProfileSpeciality")
                .value.trim(),

            bio:
              $("jbadProfileBio")
                .value.trim(),

            website_url:
              $("jbadProfileWebsite")
                .value.trim() ||
              null,

            avatar_url:
              $("jbadProfileAvatar")
                .value.trim() ||
              null,

            updated_at:
              new Date().toISOString()
          })
          .eq(
            "id",
            currentUser.id
          );

      if (error) {
        setMessage(
          "jbadProfileMessage",
          error.message,
          true
        );

        return;
      }

      await loadCurrentProfile();

      setMessage(
        "jbadProfileMessage",
        "Profile saved."
      );

      await loadEditors();
    };
}

/* =========================================================
   EDITOR PORTFOLIO
   ========================================================= */

async function renderEditorPortfolioTab() {
  const content =
    $("jbadDashboardContent");

  const {
    data: posts,
    error
  } =
    await supabase
      .from("editor_posts")
      .select("*")
      .eq(
        "editor_id",
        currentUser.id
      )
      .order("created_at", {
        ascending: false
      });

  if (error) {
    content.innerHTML = `
      <div class="jbad-empty">
        ${escapeHtml(
          error.message
        )}
      </div>
    `;

    return;
  }

  content.innerHTML = `
    <h3>
      Publish showcase work
    </h3>

    <form
      id="jbadPortfolioForm"
      class="dashboard-grid"
    >

      <label>
        Title

        <input
          id="jbadPortfolioTitle"
          maxlength="100"
          required
          placeholder="Football montage"
        >
      </label>

      <label>
        Type

        <select
          id="jbadPortfolioType"
          style="
            width:100%;
            padding:12px;
            border:1px solid #ccc;
            border-radius:8px;
          "
        >
          <option value="image">
            Image
          </option>

          <option value="video">
            Video
          </option>
        </select>
      </label>

      <label class="full-row">
        Description

        <textarea
          id="jbadPortfolioDescription"
          maxlength="500"
        ></textarea>
      </label>

      <label class="full-row">
        Media file

        <input
          id="jbadPortfolioFile"
          type="file"
          accept="
            image/jpeg,
            image/png,
            image/webp,
            image/gif,
            video/mp4,
            video/webm,
            video/quicktime
          "
          required
        >
      </label>

      <button
        class="button primary"
        type="submit"
      >
        Publish work
      </button>

    </form>

    <p
      id="jbadPortfolioMessage"
      class="form-message"
    ></p>

    <hr
      style="
        border:0;
        border-top:1px solid #ddd;
        margin:30px 0;
      "
    >

    <h3>
      Your work
    </h3>

    <div
      class="post-list"
      id="jbadOwnPosts"
    >
      ${
        posts?.length
          ? posts.map(
              (post) => `
                <div class="post-row">

                  <div>
                    <strong>
                      ${escapeHtml(
                        post.title
                      )}
                    </strong>

                    <div class="small">
                      ${escapeHtml(
                        post.media_type
                      )}
                    </div>
                  </div>

                  <button
                    class="button danger"
                    data-delete-post="${escapeAttr(
                      post.id
                    )}"
                    data-delete-url="${escapeAttr(
                      post.media_url
                    )}"
                  >
                    Delete
                  </button>

                </div>
              `
            ).join("")
          : `
            <p class="muted">
              You haven't published any work yet.
            </p>
          `
      }
    </div>
  `;

  $("jbadPortfolioForm")
    .onsubmit =
    uploadPortfolioWork;

  document
    .querySelectorAll(
      "[data-delete-post]"
    )
    .forEach((button) => {

      button.onclick =
        () =>
          deletePortfolioPost(
            button.dataset
              .deletePost,
            button.dataset
              .deleteUrl
          );

    });
}

async function uploadPortfolioWork(
  event
) {
  event.preventDefault();

  const file =
    $("jbadPortfolioFile")
      .files[0];

  if (!file) {
    setMessage(
      "jbadPortfolioMessage",
      "Choose a file first.",
      true
    );

    return;
  }

  if (
    file.size >
    50 * 1024 * 1024
  ) {
    setMessage(
      "jbadPortfolioMessage",
      "That file is over the 50 MB limit.",
      true
    );

    return;
  }

  const type =
    $("jbadPortfolioType")
      .value;

  if (
    type === "image" &&
    !file.type.startsWith(
      "image/"
    )
  ) {
    setMessage(
      "jbadPortfolioMessage",
      "Choose an image file.",
      true
    );

    return;
  }

  if (
    type === "video" &&
    !file.type.startsWith(
      "video/"
    )
  ) {
    setMessage(
      "jbadPortfolioMessage",
      "Choose a video file.",
      true
    );

    return;
  }

  setMessage(
    "jbadPortfolioMessage",
    "Uploading..."
  );

  const safeName =
    file.name
      .toLowerCase()
      .replace(
        /[^a-z0-9._-]+/g,
        "-"
      );

  const path =
    `${currentUser.id}/${crypto.randomUUID()}-${safeName}`;

  const {
    error: uploadError
  } =
    await supabase.storage
      .from("portfolio")
      .upload(
        path,
        file,
        {
          upsert: false,
          contentType:
            file.type
        }
      );

  if (uploadError) {
    setMessage(
      "jbadPortfolioMessage",
      uploadError.message,
      true
    );

    return;
  }

  const {
    data: publicData
  } =
    supabase.storage
      .from("portfolio")
      .getPublicUrl(path);

  const {
    error: insertError
  } =
    await supabase
      .from("editor_posts")
      .insert({
        editor_id:
          currentUser.id,

        title:
          $("jbadPortfolioTitle")
            .value.trim(),

        description:
          $("jbadPortfolioDescription")
            .value.trim(),

        media_url:
          publicData.publicUrl,

        media_type:
          type
      });

  if (insertError) {

    await supabase.storage
      .from("portfolio")
      .remove([
        path
      ]);

    setMessage(
      "jbadPortfolioMessage",
      insertError.message,
      true
    );

    return;
  }

  setMessage(
    "jbadPortfolioMessage",
    "Published!"
  );

  await renderEditorPortfolioTab();

  await loadPortfolio();
}

async function deletePortfolioPost(
  postId,
  mediaUrl
) {
  if (
    !confirm(
      "Delete this portfolio post?"
    )
  ) {
    return;
  }

  const marker =
    "/storage/v1/object/public/portfolio/";

  let path = null;

  if (
    mediaUrl &&
    mediaUrl.includes(marker)
  ) {
    path =
      decodeURIComponent(
        mediaUrl.split(
          marker
        )[1]
      );
  }

  if (path) {
    await supabase.storage
      .from("portfolio")
      .remove([
        path
      ]);
  }

  const {
    error
  } =
    await supabase
      .from("editor_posts")
      .delete()
      .eq(
        "id",
        postId
      );

  if (error) {
    alert(error.message);
    return;
  }

  await renderEditorPortfolioTab();

  await loadPortfolio();
}

/* =========================================================
   DEAL BUTTON IN CHAT
   ========================================================= */

function addDealButtonToChat() {
  const header =
    $("jbadChatHeader");

  if (!header) return;

  if (
    currentProfile?.role !==
    "editor"
  ) {
    return;
  }

  if (
    header.querySelector(
      "#jbadCreateDealButton"
    )
  ) {
    return;
  }

  const button =
    document.createElement(
      "button"
    );

  button.id =
    "jbadCreateDealButton";

  button.className =
    "button primary";

  button.style.marginTop =
    "10px";

  button.textContent =
    "Send a deal";

  button.onclick =
    () =>
      openDealForm(
        currentConversation
      );

  header.appendChild(
    button
  );
}

/* =========================================================
   REALTIME DEAL / ORDER UPDATES
   ========================================================= */

function subscribeToDeals() {
  if (
    !supabase ||
    !currentUser
  ) {
    return;
  }

  if (dealSubscription) {
    supabase.removeChannel(
      dealSubscription
    );
  }

  dealSubscription =
    supabase
      .channel(
        "jbad-deals-" +
        currentUser.id
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "deals"
        },
        async () => {

          if (
            $("jbadDealsContent")
          ) {
            await loadDeals();
          }

        }
      )
      .subscribe();
}

function subscribeToOrders() {
  if (
    !supabase ||
    !currentUser
  ) {
    return;
  }

  if (orderSubscription) {
    supabase.removeChannel(
      orderSubscription
    );
  }

  orderSubscription =
    supabase
      .channel(
        "jbad-orders-" +
        currentUser.id
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders"
        },
        async () => {

          if (
            $("jbadOrdersContent")
          ) {
            await loadOrders();
          }

        }
      )
      .subscribe();
}

/* =========================================================
   PAYMENT SECTION
   ========================================================= */

function updatePaymentSection() {
  const paymentSection =
    $("payments");

  if (!paymentSection) {
    return;
  }

  const heading =
    paymentSection.querySelector(
      "h2"
    );

  const intro =
    paymentSection.querySelector(
      ".section-intro"
    );

  if (heading) {
    heading.textContent =
      "Payments happen after a deal.";
  }

  if (intro) {
    intro.textContent =
      "Agree the project, price and delivery details with an editor first. Once the deal is accepted, the order is ready for secure payment.";
  }

  const form =
    $("paymentForm");

  if (form) {
    form.innerHTML = `
      <div
        style="
          padding:25px;
          background:#f5f5f3;
          border-radius:12px;
        "
      >

        <h3>
          No random payment amounts.
        </h3>

        <p>
          Jbad will use the agreed price from your accepted deal.
        </p>

        <p>
          This keeps the customer and editor on the same page about exactly what is being purchased.
        </p>

        <button
          type="button"
          class="button primary"
          id="openOrdersFromPayment"
        >
          View my orders
        </button>

      </div>
    `;

    $("openOrdersFromPayment").onclick =
      async () => {

        if (!currentUser) {
          openMarketplaceAuth(
            "login",
            openDashboard
          );

          return;
        }

        await openDashboard();

        const orderTab =
          document.querySelector(
            '[data-dashboard-tab="orders"]'
          );

        if (orderTab) {
          orderTab.click();
        }
      };
  }
}

/* =========================================================
   INITIALISE
   ========================================================= */

async function initialise() {
  addMarketplaceStyles();

  createMarketplaceModals();

  setupMainAuthButton();

  updatePaymentSection();

  if (!configured) {
    console.warn(
      "Supabase is not configured."
    );

    return;
  }

  await refreshUser();

  await loadEditors();

  setupEditorMessageButtons();

  await loadPortfolio();

  subscribeToDeals();

  subscribeToOrders();

  /*
    Auth changes
  */

  supabase.auth.onAuthStateChange(
    async () => {
      await refreshUser();

      await loadEditors();

      setupEditorMessageButtons();

      await loadPortfolio();

      subscribeToDeals();

      subscribeToOrders();
    }
  );
}

/* =========================================================
   EVENTS
   ========================================================= */

document.addEventListener(
  "click",
  (event) => {

    const editorButton =
      event.target.closest(
        "[data-message-editor]"
      );

    if (editorButton) {
      startConversationWithEditor(
        editorButton.dataset
          .messageEditor
      );
    }

  }
);

document.addEventListener(
  "DOMContentLoaded",
  initialise
);
