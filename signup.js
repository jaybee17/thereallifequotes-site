/* Free guides sign-up form. Puts a form in every <div class="rlq-signup"></div>.
   It sends first name + email to our own sign-up helper (api.thereallifequotes.com),
   which checks for bots and asks Brevo to send a "please confirm" email. */
(function () {
  var API = "https://api.thereallifequotes.com/subscribe";
  var SITEKEY = "0x4AAAAAAG2cQ8ge0OLwHcCJ";
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (local) SITEKEY = "1x00000000000000000000AA"; // Cloudflare's test key, for previews on this PC only

  var css =
    ".rlq-f{display:flex;flex-direction:column;gap:10px;text-align:left;padding:18px;font-family:'Montserrat',system-ui,sans-serif;color:#1b2531}" +
    ".rlq-f h3{font-family:'Lora',Georgia,serif;font-weight:500;font-size:22px;margin:0}" +
    ".rlq-f p{margin:0;font-size:14px;color:#5a6a7a}" +
    ".rlq-f label{font-size:13px;font-weight:600}" +
    ".rlq-f input{width:100%;padding:12px 14px;border:1px solid #c9d4de;border-radius:10px;font:inherit;font-size:15px;color:#1b2531;background:#fff}" +
    ".rlq-f input:focus{outline:2px solid #2f6f9f;outline-offset:1px}" +
    ".rlq-f button{background:#2f6f9f;color:#fff;border:0;border-radius:12px;padding:14px 20px;font:inherit;font-weight:600;font-size:15px;cursor:pointer}" +
    ".rlq-f button[disabled]{opacity:.6;cursor:wait}" +
    ".rlq-f .rlq-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}" +
    ".rlq-f .rlq-err{color:#b3261e;font-size:13.5px;min-height:1em}" +
    ".rlq-f .rlq-ts{min-height:65px}" +
    ".rlq-f .rlq-small{font-size:12px;color:#5a6a7a}" +
    ".rlq-done{padding:22px 18px;text-align:left;color:#1b2531;font-family:'Montserrat',system-ui,sans-serif}" +
    ".rlq-done h3{font-family:'Lora',Georgia,serif;font-weight:500;font-size:24px;margin:0 0 10px}" +
    ".rlq-done p{margin:0 0 10px;font-size:15px;line-height:1.55}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  var n = 0;
  function build(box) {
    n++;
    var id = "rlq" + n;
    // Inside a page's own form box the page already has a heading and small print.
    var full = !box.closest(".formwrap");
    box.innerHTML =
      '<form class="rlq-f" novalidate>' +
      (full ? "<h3>Get your 4 free guides</h3>" +
      "<p>Enter your first name and email. We will send you an email to confirm, then all 4 guides are yours.</p>" : "") +
      '<label for="' + id + 'n">First name</label>' +
      '<input id="' + id + 'n" name="firstName" autocomplete="given-name" maxlength="40" required>' +
      '<label for="' + id + 'e">Email</label>' +
      '<input id="' + id + 'e" name="email" type="email" autocomplete="email" maxlength="120" required>' +
      '<div class="rlq-hp" aria-hidden="true"><label for="' + id + 'w">Leave this empty</label>' +
      '<input id="' + id + 'w" name="website" tabindex="-1" autocomplete="off"></div>' +
      '<div class="rlq-ts"></div>' +
      '<div class="rlq-err" role="alert"></div>' +
      '<button type="submit">Send me the free guides</button>' +
      (full ? '<p class="rlq-small">Free. No spam. You can unsubscribe anytime.</p>' : "") +
      "</form>";
    var form = box.querySelector("form");
    var started = Date.now();
    var token = "";
    var widget = null;
    var err = form.querySelector(".rlq-err");
    var btn = form.querySelector("button");

    function renderCheck() {
      if (!window.turnstile) return setTimeout(renderCheck, 200);
      widget = window.turnstile.render(form.querySelector(".rlq-ts"), {
        sitekey: SITEKEY,
        callback: function (t) { token = t; err.textContent = ""; },
        "expired-callback": function () { token = ""; },
        "error-callback": function () { token = ""; }
      });
    }
    renderCheck();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      err.textContent = "";
      var name = form.firstName.value.trim();
      var email = form.email.value.trim();
      if (!name) { err.textContent = "Please enter your first name."; form.firstName.focus(); return; }
      if (!/^\S+@\S+\.\S+$/.test(email)) { err.textContent = "Please enter your email address."; form.email.focus(); return; }
      if (!token) { err.textContent = "Please wait for the check box above to finish, then try again."; return; }
      btn.disabled = true;
      btn.textContent = "Sending...";
      var body = JSON.stringify({ firstName: name, email: email, website: form.website.value, t: started, token: token });
      var done = function () {
        box.innerHTML =
          '<div class="rlq-done" role="status"><h3>Almost done, ' + escapeHtml(name) + "!</h3>" +
          "<p>We just sent an email to <b>" + escapeHtml(email) + "</b>.</p>" +
          "<p>Open it and tap the <b>confirm</b> button. Your 4 free guides open right after.</p>" +
          '<p style="color:#5a6a7a;font-size:13.5px">Not there in a few minutes? Look in your spam or promotions folder.</p></div>';
      };
      if (local) { setTimeout(done, 600); return; } // preview on this PC: nothing is sent
      fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: body })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (d) {
          if (d && d.ok) return done();
          throw new Error((d && d.error) || "We could not sign you up right now. Please try again.");
        })
        .catch(function (x) {
          err.textContent = x && x.message && x.message !== "Failed to fetch" ? x.message : "We could not sign you up right now. Please try again.";
          btn.disabled = false;
          btn.textContent = "Send me the free guides";
          token = "";
          if (window.turnstile && widget !== null) window.turnstile.reset(widget);
        });
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  var ts = document.createElement("script");
  ts.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  ts.async = true;
  document.head.appendChild(ts);

  function init() {
    document.querySelectorAll(".rlq-signup").forEach(build);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
