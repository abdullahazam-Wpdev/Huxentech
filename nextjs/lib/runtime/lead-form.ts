/**
 * Lead forms (Round 3 §5). Port of build/lead-form.js: validate → POST /api/contact/ → success / error state.
 * Falls back to an email draft only when the backend answers `not_configured`.
 */
import type { Scope } from "./scope";

type Payload = Record<string, string | string[] | boolean | number>;

export function initLeadForms(scope: Scope, forms: HTMLFormElement[]): void {
  const zh = document.documentElement.lang.startsWith("zh");
  const T = {
    sending: zh ? "正在提交…" : "Sending…",
    ok: zh ? "提交成功！感谢您的联系，HUXENTECH 团队会尽快与您沟通。" : "Thank you — your enquiry has been received. The HUXENTECH team will be in touch soon.",
    err: zh ? "提交暂时未成功，请稍后重试，或通过页面提供的邮箱直接联系我们。" : "Your enquiry could not be sent right now. Please try again later, or email us directly at info@huxentech.com.",
    busy: zh ? "提交过于频繁，请稍后再试，或直接发送邮件至 info@huxentech.com。" : "Too many submissions — please try again in a few minutes, or email info@huxentech.com.",
    svc: zh ? "请至少选择一项需要的服务。" : "Please choose at least one service.",
    mail: zh ? "已为您打开邮件应用，请在邮件中确认并点击发送。如未自动打开，请直接发送邮件至 info@huxentech.com。" : "Your email app has opened with a draft. Press send to submit. If nothing opened, email info@huxentech.com.",
  };
  forms.forEach((form) => {
    const t0 = Date.now();
    const status = form.querySelector<HTMLElement>(".form-status,.xform-status");
    const say = (msg: string, kind = "") => { if (status) { status.textContent = msg; status.dataset.state = kind; } };
    scope.add(() => say(""));
    const collect = (): Payload => {
      const d: Payload = {};
      form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input[name],select[name],textarea[name]").forEach((el) => {
        if (el instanceof HTMLInputElement && el.type === "checkbox") {
          if (el.name === "consent") { d.consent = el.checked; return; }
          if (el.checked) d[el.name] = [...((d[el.name] as string[]) || []), el.value];
          return;
        }
        if (el instanceof HTMLSelectElement && el.multiple) { d[el.name] = [...el.selectedOptions].map((o) => o.value || o.text); return; }
        d[el.name] = el.value.trim();
      });
      return d;
    };
    const mailto = (d: Payload) => {
      const subject = encodeURIComponent(String(d.subject || form.dataset.subject || "Website enquiry"));
      const body = Object.entries(d)
        .filter(([k, v]) => !["subject", "hp", "consent"].includes(k) && v !== "" && !(Array.isArray(v) && !v.length))
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join("\n");
      location.href = `mailto:info@huxentech.com?subject=${subject}&body=${encodeURIComponent(body)}`;
      say(T.mail, "info");
    };
    scope.on(form, "submit", (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const d = collect();
      const needsSvc = !!form.querySelector("[name=services]") && form.dataset.servicesRequired !== undefined;
      if (needsSvc && !(Array.isArray(d.services) && d.services.length)) { say(T.svc, "error"); return; }
      const kind = form.dataset.form || (form.querySelector("[name=website][required]") ? "audit" : "contact");
      const btn = form.querySelector<HTMLButtonElement>("[type=submit]");
      if (btn) btn.disabled = true;
      say(T.sending, "info");
      fetch("/api/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...d, form: kind, lang: zh ? "zh" : "en", t: Date.now() - t0, page: location.pathname }),
      })
        .then((r) => r.json().catch(() => ({})).then((j: { ok?: boolean; error?: string }) => ({ r, j })))
        .then(({ r, j }) => {
          if (!scope.alive) return;
          if (r.ok && j.ok) { say(T.ok, "ok"); form.reset(); }
          else if (j.error === "not_configured") mailto(d);
          else if (r.status === 429) say(T.busy, "error");
          else say(T.err, "error");
        })
        .catch(() => scope.alive && say(T.err, "error"))
        .finally(() => { if (btn) btn.disabled = false; });
    });
  });
}
