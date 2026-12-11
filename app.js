document.addEventListener("DOMContentLoaded", () => {
    const days = document.getElementById("campaignDays");
    const mode = document.getElementById("campaignMode");
    const price = document.getElementById("campaignPrice");
    const note = document.getElementById("campaignPriceNote");

    if (!days || !mode || !price || !note) return;

    const prices = {
        10: 2.00,
        20: 3.50,
        30: 5.00
    };

    function updateCampaignPrice() {
        const basePrice = prices[Number(days.value)];

        if (basePrice === undefined) {
            price.textContent = "Select campaign duration";
            return;
        }

        const flexible = mode.value === "flexible";
        const finalPrice = flexible ? basePrice * 0.80 : basePrice;

        price.textContent = "$" + finalPrice.toFixed(2) + " USD";

        note.textContent = flexible
            ? "20% discount. Visits are not guaranteed."
            : "All contracted visits are guaranteed. Uncompleted visits are refunded proportionally.";
    }

    days.addEventListener("change", updateCampaignPrice);
    mode.addEventListener("change", updateCampaignPrice);

    updateCampaignPrice();
});

const BACKEND_URL =
    "https://growdrops-backend.mariaeugebrb.workers.dev";

// Public OAuth Client ID from Google Cloud (ends in
// .apps.googleusercontent.com). It is NOT a secret.
// While it is empty, Google sign-in stays disabled.
const GOOGLE_CLIENT_ID = "";
let loginTurnstileWidget = null;
let registerTurnstileWidget = null;
let faucetTurnstileWidget = null;
let ptcTurnstileWidget = null;
let turnstileScriptPromise = null;

function loadTurnstileScript() {
    if (window.turnstile) {
        return Promise.resolve();
    }

    if (turnstileScriptPromise) {
        return turnstileScriptPromise;
    }

    turnstileScriptPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;

        script.onload = () => {
            if (window.turnstile) {
                resolve();
            } else {
                reject(new Error("Turnstile could not be initialized"));
            }
        };

        script.onerror = () => {
            turnstileScriptPromise = null;
            reject(new Error("Turnstile script could not be loaded"));
        };

        document.head.appendChild(script);
    });

    return turnstileScriptPromise;
}

async function loadTurnstileWidget(view) {
    const containerId = `${view}-turnstile`;

    const container = document.getElementById(containerId);

    if (!container) {
        console.error(`Turnstile container not found: ${containerId}`);
        return;
    }

    const getWidget = () => {
        if (view === "register") return registerTurnstileWidget;
        if (view === "faucet") return faucetTurnstileWidget;
        if (view === "ptc") return ptcTurnstileWidget;
        return loginTurnstileWidget;
    };

    try {
        await loadTurnstileScript();

        if (getWidget() !== null) {
            turnstile.reset(getWidget());
            return;
        }

        const widgetId = turnstile.render(`#${containerId}`, {
            sitekey: "0x4AAAAAAGhLolXwXS429sYh",
            theme: "dark"
        });

        if (view === "register") {
            registerTurnstileWidget = widgetId;
        } else if (view === "faucet") {
            faucetTurnstileWidget = widgetId;
        } else if (view === "ptc") {
            ptcTurnstileWidget = widgetId;
        } else {
            loginTurnstileWidget = widgetId;
        }

    } catch (error) {
        console.error("Turnstile loading error:", error);
        container.textContent = "CAPTCHA could not be loaded. Please refresh the page and try again.";
    }
}

const registerForm = document.getElementById("register-form");
const loginForm = document.getElementById("login-form");


const registerPanel = document.getElementById("register-panel");
const loginPanel = document.getElementById("login-panel");
const accountSwitcher = document.getElementById("account-switcher");
const accountLoggedIn = document.getElementById("account-logged-in");


const showLoginButton = document.getElementById("show-login");
const showRegisterButton = document.getElementById("show-register");


const sessionLink = document.getElementById("session-link");
const sessionEmail = document.getElementById("session-email");
const logoutButton = document.getElementById("logout-button");
const accountEmail = document.getElementById("account-email");
const headerEarnings = document.getElementById("header-earnings");


const siteNotice = document.getElementById("site-notice");
const registerMessage = document.getElementById("register-message");
const loginMessage = document.getElementById("login-message");


let authToken = sessionStorage.getItem("growdropsToken");
let noticeTimeout = null;


function showNotice(message, duration = 6000) {
    siteNotice.textContent = message;
    siteNotice.hidden = false;


    clearTimeout(noticeTimeout);


    noticeTimeout = setTimeout(() => {
        siteNotice.hidden = true;
    }, duration);
}


function showAccountView(view) {
    const showRegister = view === "register";


    loginPanel.hidden = showRegister;
    registerPanel.hidden = !showRegister;


    showLoginButton.setAttribute(
        "aria-pressed",
        String(!showRegister)
    );


    showRegisterButton.setAttribute(
        "aria-pressed",
        String(showRegister)
    );
}


function showDashboardTab(tabName) {
    document.querySelectorAll("[data-dashboard-tab]").forEach((button) => {
        const selected = button.dataset.dashboardTab === tabName;
        button.setAttribute("aria-selected", String(selected));
    });


    document.querySelectorAll("[data-dashboard-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.dashboardPanel !== tabName;
    });
}


document.querySelectorAll("[data-dashboard-tab]").forEach((button) => {
    button.addEventListener("click", () => {
        const tabName = button.dataset.dashboardTab;
        showDashboardTab(tabName);


        if (tabName === "ptc") {
            loadPtcCampaigns();
        }

        if (tabName === "faucet") {
            loadFaucet();
        }
    });
});


function updateSessionUI(user = null) {
    document.body.classList.toggle("logged-in", Boolean(user));


    if (user) {
        sessionLink.textContent = "Logged in as";
        sessionLink.removeAttribute("href");


        sessionEmail.textContent = user.email;
        accountEmail.textContent = user.email;


        logoutButton.hidden = false;
        headerEarnings.hidden = false;


        accountSwitcher.hidden = true;
        loginPanel.hidden = true;
        registerPanel.hidden = true;
        accountLoggedIn.hidden = false;
        showDashboardTab("my-account");
        loadDashboard();


    } else {
        sessionLink.textContent = "Not logged in";
        sessionLink.href = "#login-panel";


        sessionEmail.textContent = "";
        accountEmail.textContent = "";


        logoutButton.hidden = true;
        headerEarnings.hidden = true;


        accountSwitcher.hidden = false;
        accountLoggedIn.hidden = true;


        showAccountView("login");
        loadTurnstileWidget("login");
    }
}
function showLoginError(message) {
    loginMessage.replaceChildren();
    loginMessage.textContent = message;


    if (message.toLowerCase().includes("verify your email")) {
        loginMessage.appendChild(document.createElement("br"));


        const resendLink = document.createElement("a");
        resendLink.href = "resend.html";
        resendLink.target = "_blank";
        resendLink.rel = "noopener noreferrer";
        resendLink.textContent = "Resend verification email";


        loginMessage.appendChild(resendLink);
    }


    showNotice(message);
}


// ============================================================
// PTC: view ads and earn satoshis
// ============================================================
const ptcVisitBox = document.getElementById("ptc-visit-box");
const ptcVisitTitle = document.getElementById("ptc-visit-title");
const ptcVisitStatus = document.getElementById("ptc-visit-status");
const ptcConfirmForm = document.getElementById("ptc-confirm-form");
const ptcAddress = document.getElementById("ptc-address");
const ptcConfirmButton = document.getElementById("ptc-confirm-button");
const ptcMessage = document.getElementById("ptc-message");

let ptcVisit = null;

function stopPtcVisit() {
    if (ptcVisit && ptcVisit.timer) {
        clearInterval(ptcVisit.timer);
    }

    ptcVisit = null;

    if (ptcVisitBox) {
        ptcVisitBox.hidden = true;
        ptcConfirmForm.hidden = true;
        ptcVisitStatus.textContent = "";
        ptcMessage.textContent = "";
    }
}

async function loadPtcCampaigns() {
    const campaignList = document.getElementById("ptc-campaign-list");


    if (!authToken) {
        campaignList.textContent = "Please log in to view available advertisements.";
        return;
    }


    campaignList.innerHTML = `
<div class="dashboard-empty">
Loading advertisements...
</div>
`;


    try {
        const response = await fetch(`${BACKEND_URL}/ptc/campaigns`, {
            headers: {
                "Authorization": `Bearer ${authToken}`
            }
        });


        const data = await response.json();


        if (!response.ok) {
            throw new Error(data.error || "Could not load advertisements.");
        }


        campaignList.replaceChildren();


        if (data.campaigns.length === 0) {
            const emptyMessage = document.createElement("div");
            emptyMessage.className = "dashboard-empty";
            emptyMessage.textContent = "No PTC ads are available yet.";
            campaignList.appendChild(emptyMessage);
            return;
        }


        data.campaigns.forEach((campaign) => {
            const card = document.createElement("article");
            card.className = "dashboard-card";


            const title = document.createElement("h4");
            title.textContent = campaign.title;


            const description = document.createElement("p");
            description.textContent = campaign.description || "";


            const duration = document.createElement("p");
            duration.textContent = `Time on ad: ${campaign.visit_seconds} seconds`;


            const reward = document.createElement("p");
            reward.className = "ptc-reward";
            reward.textContent = data.rewardSats > 0
                ? `Reward: ${data.rewardSats} sats`
                : "Reward: none right now";


            const button = document.createElement("button");
            button.type = "button";
            button.className = "button ptc-visit-button";

            if (campaign.visited_today) {
                button.disabled = true;
                button.textContent = "Visited today";
            } else {
                button.textContent = "Visit ad";
                button.addEventListener("click", () => {
                    startPtcVisit(campaign, button);
                });
            }


            card.append(title, description, duration, reward, button);
            campaignList.appendChild(card);
        });


    } catch (error) {
        campaignList.textContent = error.message;
    }
}

async function startPtcVisit(campaign, button) {
    if (ptcVisit) {
        ptcVisitBox.hidden = false;
        ptcMessage.textContent = "Finish your current visit first.";
        return;
    }

    // The tab is opened right now, inside the click, so pop-up blockers
    // allow it. It is pointed to the ad once the server confirms the visit.
    const adWindow = window.open("about:blank", "_blank");

    if (!adWindow) {
        ptcVisitBox.hidden = false;
        ptcVisitStatus.textContent = "";
        ptcMessage.textContent =
            "Your browser blocked the ad window. Allow pop-ups for this site and try again.";
        return;
    }

    adWindow.opener = null;

    button.disabled = true;
    ptcVisitBox.hidden = false;
    ptcConfirmForm.hidden = true;
    ptcMessage.textContent = "";
    ptcVisitTitle.textContent = campaign.title;
    ptcVisitStatus.textContent = "Opening the ad...";

    try {
        const response = await fetch(`${BACKEND_URL}/ptc/visits/start`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authToken}`
            },
            body: JSON.stringify({ campaign_id: campaign.id })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not start the visit.");
        }

        adWindow.location.href = data.targetUrl;

        beginPtcCountdown(data.visitId, data.visitSeconds, adWindow);

    } catch (error) {
        adWindow.close();
        button.disabled = false;
        ptcVisitStatus.textContent = "";
        ptcMessage.textContent = error.message;
    }
}

function beginPtcCountdown(visitId, seconds, adWindow) {
    let secondsLeft = seconds;

    ptcVisit = { visitId, adWindow, timer: null };
    ptcVisitStatus.textContent = `Keep the ad open: ${secondsLeft}s`;

    ptcVisit.timer = setInterval(() => {
        if (adWindow.closed) {
            clearInterval(ptcVisit.timer);
            ptcVisit = null;
            ptcVisitStatus.textContent = "";
            ptcMessage.textContent =
                "The ad tab was closed before the timer ended. Start the visit again.";
            loadPtcCampaigns();
            return;
        }

        secondsLeft -= 1;

        if (secondsLeft > 0) {
            ptcVisitStatus.textContent = `Keep the ad open: ${secondsLeft}s`;
            return;
        }

        clearInterval(ptcVisit.timer);
        ptcVisit.timer = null;

        ptcVisitStatus.textContent =
            "Timer complete. Confirm your visit to receive your reward.";
        ptcConfirmForm.hidden = false;

        try {
            const savedAddress = localStorage.getItem("growdropsFaucetAddress");

            if (savedAddress && !ptcAddress.value) {
                ptcAddress.value = savedAddress;
            }
        } catch {
            // Browser storage is not available: nothing to restore.
        }

        loadTurnstileWidget("ptc");
    }, 1000);
}

if (ptcConfirmForm) {
    ptcConfirmForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!ptcVisit) return;

        if (!window.turnstile || ptcTurnstileWidget === null) {
            ptcMessage.textContent =
                "Security verification is still loading. Please try again.";
            return;
        }

        const turnstileToken = turnstile.getResponse(ptcTurnstileWidget);

        if (!turnstileToken) {
            ptcMessage.textContent =
                "Please complete the security verification.";
            return;
        }

        const address = ptcAddress.value.trim();

        ptcConfirmButton.disabled = true;
        ptcConfirmButton.textContent = "Processing...";
        ptcMessage.textContent = "Confirming your visit...";

        try {
            const response = await fetch(`${BACKEND_URL}/ptc/visits/complete`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    visit_id: ptcVisit.visitId,
                    address,
                    turnstileToken
                })
            });

            const data = await response.json();

            if (!response.ok) {
                const visitError = new Error(
                    data.error || "Could not confirm the visit."
                );
                visitError.code = data.code;
                visitError.status = response.status;
                throw visitError;
            }

            try {
                localStorage.setItem("growdropsFaucetAddress", address);
            } catch {
                // Browser storage is not available: address is not remembered.
            }

            ptcVisit = null;
            ptcConfirmForm.hidden = true;
            ptcVisitStatus.textContent = "";
            renderPayoutMessage(ptcMessage, data.message, null);
            showNotice(data.message);

            loadPtcCampaigns();
            loadDashboard();

        } catch (error) {
            renderPayoutMessage(ptcMessage, error.message, error.code);

            // The visit can no longer be confirmed: leave the flow.
            if (error.status === 404 || error.status === 409) {
                if (ptcVisit && ptcVisit.timer) {
                    clearInterval(ptcVisit.timer);
                }

                ptcVisit = null;
                ptcConfirmForm.hidden = true;
                ptcVisitStatus.textContent = "";
                loadPtcCampaigns();
            }

        } finally {
            if (window.turnstile && ptcTurnstileWidget !== null) {
                turnstile.reset(ptcTurnstileWidget);
            }

            ptcConfirmButton.disabled = false;
            ptcConfirmButton.textContent = "Confirm visit and get reward";
        }
    });
}

const campaignForm = document.getElementById("campaignForm");

campaignForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const token = sessionStorage.getItem("growdropsToken");

    if (!token) {
        alert("Please log in before creating a campaign.");
        return;
    }

    const submitButton = campaignForm.querySelector(
        'button[type="submit"]'
    );

    submitButton.disabled = true;
    submitButton.textContent = "Processing...";

    try {
        const campaignData = {
            title: campaignForm.elements.title.value.trim(),
            target_url: campaignForm.elements.url.value.trim(),
            description: campaignForm.elements.description.value.trim(),
            campaign_days: Number(campaignForm.elements.campaign_days.value),
            visit_seconds: Number(campaignForm.elements.visit_seconds.value),
            campaign_mode: campaignForm.elements.campaign_mode.value
        };

        const response = await fetch(
            `${BACKEND_URL}/ptc/campaigns`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify(campaignData)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not create campaign.");
        }

        if (!result.checkout) {
            throw new Error("Payment checkout information is missing.");
        }

        const checkoutForm = document.createElement("form");
        checkoutForm.method = "POST";
        checkoutForm.action = result.checkout.action;

        Object.entries(result.checkout.fields).forEach(([name, value]) => {
            const input = document.createElement("input");
            input.type = "hidden";
            input.name = name;
            input.value = value;
            checkoutForm.appendChild(input);
        });

        document.body.appendChild(checkoutForm);
        checkoutForm.submit();

    } catch (error) {
        alert(error.message);
        submitButton.disabled = false;
        submitButton.textContent = "Save Campaign";
    }
});

async function checkBackend() {
    try {
        const response = await fetch(`${BACKEND_URL}/health`);


        if (!response.ok) {
            throw new Error("Backend unavailable");
        }


        const data = await response.json();
        console.log("GrowDrops backend:", data);


    } catch (error) {
        console.error(
            "Could not connect to GrowDrops backend:",
            error
        );
    }
}


showLoginButton.addEventListener("click", () => {
    showAccountView("login");
    loadTurnstileWidget("login");
});

showRegisterButton.addEventListener("click", () => {
    showAccountView("register");
    loadTurnstileWidget("register");
});


document.querySelectorAll("[data-account-view]").forEach((link) => {
    link.addEventListener("click", () => {
        const view = link.dataset.accountView;
        showAccountView(view);
        loadTurnstileWidget(view);
    });
});


registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();


    const submitButton = registerForm.querySelector(
        'button[type="submit"]'
    );


    const email =
        document.getElementById("register-email").value.trim();


    const password =
        document.getElementById("register-password").value;
    if (!window.turnstile || registerTurnstileWidget === null) {
        registerMessage.textContent = "Security verification is still loading. Please try again.";
        submitButton.disabled = false;
        submitButton.textContent = "Create Account";
        return;
    }

    const turnstileToken = turnstile.getResponse(registerTurnstileWidget);

    if (!turnstileToken) {
        registerMessage.textContent = "Please complete the security verification.";
        submitButton.disabled = false;
        submitButton.textContent = "Create Account";
        return;
    }
    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";
    registerMessage.textContent = "Creating your account...";


    try {
        const response = await fetch(`${BACKEND_URL}/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password, turnstileToken })
        });


        const data = await response.json();


        if (!response.ok) {
            throw new Error(data.error || "Registration failed");
        }


        const successMessage =
            `${data.message} If you don't see the verification email, ` +
            "please check your Spam or Promotions folder.";


        registerMessage.textContent = successMessage;
        registerForm.reset();


        showNotice(successMessage);


    } catch (error) {
        registerMessage.textContent = error.message;
        showNotice(error.message);


    } finally {

        if (window.turnstile && registerTurnstileWidget !== null) {
            turnstile.reset(registerTurnstileWidget);
        }

        submitButton.disabled = false;
        submitButton.textContent = "Create Account";
    }

});


loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();


    const submitButton = loginForm.querySelector(
        'button[type="submit"]'
    );


    const email =
        document.getElementById("login-email").value.trim();


    const password =
        document.getElementById("login-password").value;
    if (!window.turnstile || loginTurnstileWidget === null) {
        loginMessage.textContent = "Security verification is still loading. Please try again.";
        submitButton.disabled = false;
        submitButton.textContent = "Log In";
        return;
    }

    const turnstileToken = turnstile.getResponse(loginTurnstileWidget);

    if (!turnstileToken) {
        loginMessage.textContent = "Please complete the security verification.";
        submitButton.disabled = false;
        submitButton.textContent = "Log In";
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Logging in...";
    loginMessage.textContent = "Logging in...";


    try {
        const response = await fetch(`${BACKEND_URL}/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password, turnstileToken })
        });


        const data = await response.json();


        if (!response.ok) {
            throw new Error(data.error || "Login failed");
        }


        authToken = data.token;
        sessionStorage.setItem("growdropsToken", authToken);


        const sessionData = await checkSession();


        updateSessionUI(sessionData.user);


        loginMessage.textContent = "Login successful.";
        loginForm.reset();


        showNotice("Login successful.", 2000);


        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });


    } catch (error) {
        authToken = null;
        sessionStorage.removeItem("growdropsToken");
        updateSessionUI();
        showLoginError(error.message);


    } finally {
        if (window.turnstile && loginTurnstileWidget !== null) {
            turnstile.reset(loginTurnstileWidget);
        }
        submitButton.disabled = false;
        submitButton.textContent = "Log In";
    }
});


async function checkSession() {
    if (!authToken) {
        throw new Error("No active session.");
    }


    const response = await fetch(`${BACKEND_URL}/me`, {
        headers: {
            "Authorization": `Bearer ${authToken}`
        }
    });


    const data = await response.json();


    if (!response.ok) {
        authToken = null;
        sessionStorage.removeItem("growdropsToken");
        updateSessionUI();


        throw new Error(data.error || "Session invalid");
    }


    return data;
}


async function loadDashboard() {
    const requestToken = authToken;


    const balanceElement = document.getElementById("dashboard-balance");
    const visitsElement = document.getElementById("dashboard-ptc-visits");
    const rewardsElement = document.getElementById("dashboard-rewards");
    const activityElement = document.getElementById("dashboard-activity");


    try {
        const response = await fetch(`${BACKEND_URL}/dashboard`, {
            headers: {
                "Authorization": `Bearer ${requestToken}`
            }
        });


        const data = await response.json();


        if (!response.ok) {
            throw new Error(data.error || "Could not load dashboard");
        }


        if (requestToken !== authToken) return;


        const dashboard = data.dashboard;


        const formatUsd = (amount) =>
            `$${(amount / 1000000).toFixed(6)} USD`;


        const formatEarnings = (list) => {
            if (!list || list.length === 0) {
                return "0 sats";
            }

            return list.map((item) => {
                if (item.currency === "BTC") {
                    return `${Number(item.total).toLocaleString("en-US")} sats`;
                }

                if (Number.isInteger(item.decimals)) {
                    const value = item.total / Math.pow(10, item.decimals);
                    return `${value.toFixed(item.decimals)} ${item.currency}`;
                }

                return `${item.total} ${item.currency}`;
            }).join(" · ");
        };


        const earningsText = formatEarnings(dashboard.faucetEarnings);


        balanceElement.textContent = earningsText;
        headerEarnings.textContent = `Earned: ${earningsText}`;


        visitsElement.textContent =
            dashboard.ptcVisitsCompleted;


        rewardsElement.textContent =
            dashboard.claimsCount;


        const activityItems = [
            ...dashboard.recentClaims.map((claim) => ({
                created_at: claim.created_at,
                label: claim.is_ptc
                    ? (claim.status === "pending"
                        ? "PTC reward (processing)"
                        : "PTC reward")
                    : (claim.status === "pending"
                        ? "Faucet claim (processing)"
                        : "Faucet reward"),
                amount: claim.currency === "BTC"
                    ? `+${Number(claim.reward_amount).toLocaleString("en-US")} sats`
                    : `+${claim.reward_amount} ${claim.currency} (smallest unit)`
            })),
            ...dashboard.recentActivity.map((item) => ({
                created_at: item.created_at,
                label: item.description || item.reference_type,
                amount: `${item.entry_type === "credit" ? "+" : "-"}${formatUsd(item.amount_micro_usd)}`
            }))
        ]
            .sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))
            .slice(0, 10);


        activityElement.replaceChildren();


        if (activityItems.length === 0) {
            activityElement.textContent =
                "No account activity to display yet.";
            return;
        }


        activityItems.forEach((item) => {
            const entry = document.createElement("p");


            const description = document.createElement("span");
            description.textContent = item.label;


            const amount = document.createElement("strong");
            amount.textContent = item.amount;


            entry.append(description, document.createTextNode(" — "), amount);


            activityElement.appendChild(entry);
        });


    } catch (error) {
        if (requestToken !== authToken) return;


        console.error("Dashboard error:", error);


        balanceElement.textContent = "Unavailable";
        visitsElement.textContent = "Unavailable";
        rewardsElement.textContent = "Unavailable";
        activityElement.textContent =
            "Could not load account activity.";
    }
}




logoutButton.addEventListener("click", async () => {
    if (!authToken) {
        updateSessionUI();
        return;
    }


    logoutButton.disabled = true;
    logoutButton.textContent = "Logging out...";


    try {
        const response = await fetch(`${BACKEND_URL}/logout`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${authToken}`
            }
        });


        const data = await response.json();


        if (!response.ok) {
            throw new Error(data.error || "Could not log out");
        }


        authToken = null;
        sessionStorage.removeItem("growdropsToken");
        stopFaucetCountdown();
        stopPtcVisit();
        updateSessionUI();


        loginMessage.textContent =
            "You have logged out successfully.";


        showNotice("You have logged out successfully.", 2000);


        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });


    } catch (error) {
        loginMessage.textContent = error.message;
        showNotice(error.message);


    } finally {
        logoutButton.disabled = false;
        logoutButton.textContent = "Log Out";
    }
});


async function restoreSession() {
    if (!authToken) {
        updateSessionUI();
        return;
    }


    try {
        const sessionData = await checkSession();
        updateSessionUI(sessionData.user);
    } catch (error) {
        authToken = null;
        sessionStorage.removeItem("growdropsToken");
        updateSessionUI();
    }
}

// ============================================================
// GOOGLE SIGN-IN
// ============================================================
let googleScriptPromise = null;

function loadGoogleScript() {
    if (window.google && window.google.accounts) {
        return Promise.resolve();
    }

    if (googleScriptPromise) {
        return googleScriptPromise;
    }

    googleScriptPromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");

        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;

        script.onload = () => resolve();

        script.onerror = () => {
            googleScriptPromise = null;
            reject(new Error("Google script could not be loaded"));
        };

        document.head.appendChild(script);
    });

    return googleScriptPromise;
}

async function handleGoogleCredential(googleResponse) {
    try {
        const response = await fetch(`${BACKEND_URL}/auth/google`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ credential: googleResponse.credential })
        });


        const data = await response.json();


        if (!response.ok) {
            throw new Error(data.error || "Google sign-in failed");
        }


        authToken = data.token;
        sessionStorage.setItem("growdropsToken", authToken);


        const sessionData = await checkSession();


        updateSessionUI(sessionData.user);


        showNotice("Login successful.", 2000);


        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });


    } catch (error) {
        authToken = null;
        sessionStorage.removeItem("growdropsToken");
        updateSessionUI();


        loginMessage.textContent = error.message;
        registerMessage.textContent = error.message;
        showNotice(error.message);
    }
}

async function setupGoogleSignIn() {
    // Stays disabled (buttons hidden) until a Client ID is configured.
    if (!GOOGLE_CLIENT_ID) return;

    try {
        await loadGoogleScript();

        google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleCredential
        });

        [
            ["google-login-button", "google-login-wrap"],
            ["google-register-button", "google-register-wrap"]
        ].forEach(([buttonId, wrapId]) => {
            const button = document.getElementById(buttonId);
            const wrap = document.getElementById(wrapId);

            if (!button || !wrap) return;

            google.accounts.id.renderButton(button, {
                theme: "filled_black",
                size: "large",
                shape: "pill",
                text: "continue_with",
                width: 300
            });

            wrap.hidden = false;
        });

    } catch (error) {
        console.error("Google sign-in could not be loaded:", error);
    }
}

// ============================================================
// FAUCET
// ============================================================

function renderPayoutMessage(element, text, code) {
    element.replaceChildren(document.createTextNode(text));

    if (code === "no_faucetpay_account") {
        element.appendChild(document.createTextNode(" "));

        const link = document.createElement("a");
        link.href = "https://faucetpay.io/signup";
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Create your free FaucetPay account";

        element.appendChild(link);
    }
}

function showFaucetMessage(text, code) {
    renderPayoutMessage(faucetMessage, text, code);
}
const faucetForm = document.getElementById("faucet-form");
const faucetCurrency = document.getElementById("faucet-currency");
const faucetAddress = document.getElementById("faucet-address");
const faucetButton = document.getElementById("faucet-button");
const faucetMessage = document.getElementById("faucet-message");
const faucetReward = document.getElementById("faucet-reward");

let faucetCountdownTimer = null;
let faucetCoins = [];
let faucetPaused = false;
let faucetSecondsRemaining = 0;

function stopFaucetCountdown() {
    clearInterval(faucetCountdownTimer);
    faucetCountdownTimer = null;
}

function formatWait(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function refreshFaucetButton() {
    if (!faucetButton) return;

    if (faucetPaused) {
        faucetButton.disabled = true;
        faucetButton.textContent = "Faucet unavailable";
        return;
    }

    if (faucetSecondsRemaining > 0) {
        faucetButton.disabled = true;
        faucetButton.textContent =
            `Next claim in ${formatWait(faucetSecondsRemaining)}`;
        return;
    }

    faucetButton.disabled = false;
    faucetButton.textContent = "Claim Now";
}

function startFaucetCountdown(seconds) {
    stopFaucetCountdown();

    faucetSecondsRemaining = Math.max(0, Math.ceil(seconds));
    refreshFaucetButton();

    if (faucetSecondsRemaining === 0) return;

    faucetCountdownTimer = setInterval(() => {
        faucetSecondsRemaining -= 1;

        if (faucetSecondsRemaining <= 0) {
            faucetSecondsRemaining = 0;
            stopFaucetCountdown();
        }

        refreshFaucetButton();
    }, 1000);
}

function updateFaucetReward() {
    if (!faucetReward || !faucetCurrency) return;

    const coin = faucetCoins.find(
        (item) => item.code === faucetCurrency.value
    );

    faucetReward.textContent = coin
        ? `Reward per claim: ${coin.amount} ${coin.code}`
        : "";
}

async function loadFaucet() {
    if (!faucetForm) return;

    loadTurnstileWidget("faucet");

    if (!authToken) {
        faucetMessage.textContent = "Please log in to use the faucet.";
        return;
    }

    try {
        const response = await fetch(`${BACKEND_URL}/faucet/status`, {
            headers: {
                "Authorization": `Bearer ${authToken}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Could not load the faucet.");
        }

        faucetCoins = data.coins;
        faucetPaused = data.paused === true;

        faucetCurrency.replaceChildren();

        faucetCoins.forEach((coin) => {
            const option = document.createElement("option");
            option.value = coin.code;
            option.textContent = `${coin.name} (${coin.code})`;
            faucetCurrency.appendChild(option);
        });

        try {
            const savedAddress = localStorage.getItem("growdropsFaucetAddress");

            if (savedAddress && !faucetAddress.value) {
                faucetAddress.value = savedAddress;
            }
        } catch {
            // Browser storage is not available: nothing to restore.
        }

        faucetMessage.textContent = faucetPaused
            ? "The faucet is temporarily unavailable. Please try again later."
            : "";

        updateFaucetReward();
        startFaucetCountdown(data.secondsRemaining);

    } catch (error) {
        faucetMessage.textContent = error.message;
    }
}

if (faucetForm) {
    faucetCurrency.addEventListener("change", updateFaucetReward);

    faucetForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!authToken) {
            faucetMessage.textContent = "Please log in to use the faucet.";
            return;
        }

        if (!window.turnstile || faucetTurnstileWidget === null) {
            faucetMessage.textContent =
                "Security verification is still loading. Please try again.";
            return;
        }

        const turnstileToken = turnstile.getResponse(faucetTurnstileWidget);

        if (!turnstileToken) {
            faucetMessage.textContent =
                "Please complete the security verification.";
            return;
        }

        const address = faucetAddress.value.trim();

        faucetButton.disabled = true;
        faucetButton.textContent = "Processing...";
        faucetMessage.textContent = "Sending your reward...";

        try {
            const response = await fetch(`${BACKEND_URL}/faucet/claim`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${authToken}`
                },
                body: JSON.stringify({
                    currency: faucetCurrency.value,
                    address,
                    turnstileToken
                })
            });

            const data = await response.json();

            if (!response.ok) {
                if (data.secondsRemaining) {
                    startFaucetCountdown(data.secondsRemaining);
                }

                const claimError = new Error(
                    data.error || "Could not process your claim."
                );
                claimError.code = data.code;
                throw claimError;
            }

            faucetMessage.textContent = data.message;
            showNotice(data.message);

            try {
                localStorage.setItem("growdropsFaucetAddress", address);
            } catch {
                // Browser storage is not available: address is not remembered.
            }

            startFaucetCountdown(data.secondsRemaining);
            loadDashboard();

        } catch (error) {
            showFaucetMessage(error.message, error.code);
            refreshFaucetButton();

        } finally {
            if (window.turnstile && faucetTurnstileWidget !== null) {
                turnstile.reset(faucetTurnstileWidget);
            }

            refreshFaucetButton();
        }
    });
}


// ============================================================
// PUBLIC PAYOUT COUNTER
// ============================================================
const paymentsSection = document.getElementById("payments");
const statTotal = document.getElementById("stat-total");
const statPayments = document.getElementById("stat-payments");
const statPeople = document.getElementById("stat-people");
const statLast = document.getElementById("stat-last");
const statsNote = document.getElementById("stats-note");

let lastPayoutAt = null;

function formatTimeAgo(isoDate) {
    const seconds = Math.max(
        0,
        Math.floor((Date.now() - Date.parse(isoDate)) / 1000)
    );

    if (seconds < 60) return "just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} h ago`;

    const days = Math.floor(hours / 24);
    return `${days} day${days === 1 ? "" : "s"} ago`;
}

function renderLastPayout() {
    if (lastPayoutAt) {
        statLast.textContent = formatTimeAgo(lastPayoutAt);
    }
}

async function loadPublicStats() {
    if (!paymentsSection) return;

    try {
        const response = await fetch(`${BACKEND_URL}/stats`);
        const data = await response.json();

        if (!response.ok || !data.payments || data.payments < 1) {
            paymentsSection.hidden = true;
            return;
        }

        statTotal.textContent = data.totals.map((item) => {
            if (item.currency === "BTC") {
                return `${Number(item.total).toLocaleString("en-US")} sats`;
            }

            if (Number.isInteger(item.decimals)) {
                const value = item.total / Math.pow(10, item.decimals);
                return `${value.toFixed(item.decimals)} ${item.currency}`;
            }

            return `${item.total} ${item.currency}`;
        }).join(" · ");

        statPayments.textContent = Number(data.payments).toLocaleString("en-US");
        statPeople.textContent = Number(data.people).toLocaleString("en-US");

        lastPayoutAt = data.lastPayoutAt;
        renderLastPayout();

        statsNote.textContent = data.since
            ? `Counting payouts sent since ${new Date(data.since).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}. Numbers come straight from our records.`
            : "";

        paymentsSection.hidden = false;

    } catch (error) {
        console.error("Could not load payout counter:", error);
        paymentsSection.hidden = true;
    }
}

restoreSession();
checkBackend();
setupGoogleSignIn();
loadPublicStats();
setInterval(loadPublicStats, 60000);
setInterval(renderLastPayout, 30000);
