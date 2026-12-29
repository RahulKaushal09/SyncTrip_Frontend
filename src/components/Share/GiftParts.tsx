"use client";

import React, { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { sendOtp } from "@/utils/clubCheckout.api";
import { formatWhen } from "./shareFormat";
import s from "./ClubBookingPage.module.css";

/** Pieces both gift pages use: buying one and accepting one. */

export type Gender = "male" | "female" | "other";
export type Person = { name: string; gender: Gender | null; phone: string };

export const digitsOf = (phone: string) => phone.replace(/\D/g, "").slice(-10);
export const validPhone = (phone: string) => /^[6-9]\d{9}$/.test(digitsOf(phone));
export const validPerson = (p: Person) => p.name.trim().length >= 2 && !!p.gender && validPhone(p.phone);

export function PhoneField({ value, onChange, error, id }: { value: string; onChange: (v: string) => void; error: boolean; id: string }) {
  return (
    <div>
      <label className={s.label} htmlFor={id}>Mobile number</label>
      <div className={`${s.phoneWrap} ${error ? s.inputError : ""}`}>
        <span className={s.phonePrefix}>+91</span>
        <input
          id={id} className={s.phoneInput} inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210"
          value={value} maxLength={11} onChange={(e) => onChange(e.target.value.replace(/[^\d ]/g, ""))}
        />
      </div>
    </div>
  );
}

export function PersonForm({ value, onChange, showErrors, phoneNote }: {
  value: Person; onChange: (patch: Partial<Person>) => void; showErrors: boolean; phoneNote: string;
}) {
  return (
    <div className={s.form}>
      <div>
        <label className={s.label} htmlFor="gift-name">Your full name</label>
        <input
          id="gift-name" className={`${s.input} ${showErrors && value.name.trim().length < 2 ? s.inputError : ""}`}
          value={value.name} maxLength={50} autoComplete="name" onChange={(e) => onChange({ name: e.target.value })}
        />
      </div>
      <div>
        <span className={s.label}>Gender</span>
        <div className={s.chips}>
          {(["male", "female", "other"] as Gender[]).map((g) => (
            <button
              key={g} type="button" aria-pressed={value.gender === g} onClick={() => onChange({ gender: g })}
              className={`${s.chip} ${value.gender === g ? s.chipOn : ""}`}
            >
              {g === "male" ? "Male" : g === "female" ? "Female" : "Other"}
            </button>
          ))}
        </div>
        {showErrors && !value.gender && <p className={s.fieldError}>Choose one</p>}
      </div>
      <div>
        <PhoneField id="gift-phone" value={value.phone} error={showErrors && !validPhone(value.phone)} onChange={(phone) => onChange({ phone })} />
        <p className={s.helper}>{phoneNote}</p>
      </div>
    </div>
  );
}

export function OtpBox({ phone, busy, error, submitLabel, onSubmit, onBack, onError }: {
  phone: string; busy: boolean; error: string | null; submitLabel: string;
  onSubmit: (otp: string) => void; onBack: () => void; onError: (e: unknown) => void;
}) {
  const [otp, setOtp] = useState("");
  const [resendIn, setResendIn] = useState(30);
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);
  const digits = digitsOf(phone);
  const submit = () => { if (otp.length >= 4 && !busy) onSubmit(otp); };
  return (
    <div className={s.otpBox}>
      <p className={s.helper}>Enter the code sent to <strong>+91 {digits.slice(0, 5)} {digits.slice(5)}</strong></p>
      <input
        className={s.otpInput} inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} aria-label="Code"
        value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <div className={s.otpLinks}>
        <button type="button" className={s.linkBtn} onClick={onBack}>Change details</button>
        <button
          type="button" className={s.linkBtn} disabled={resendIn > 0}
          onClick={async () => { try { await sendOtp(digits); setResendIn(30); } catch (e) { onError(e); } }}
        >
          {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
        </button>
      </div>
      {error && <div className={s.error} role="alert">{error}</div>}
      <button type="button" className={s.primaryBtn} disabled={otp.length < 4 || busy} onClick={submit}>
        {busy ? <span className={s.spinner} /> : submitLabel}
      </button>
    </div>
  );
}

export function EventCard({ title, startsAt, endsAt, place, image, kicker }: {
  title: string; startsAt: string; endsAt?: string | null; place: string; image?: string | null; kicker?: string | null;
}) {
  return (
    <section className={`${s.glass} ${s.eventCard}`}>
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className={s.eventImg} />
      )}
      <div>
        {kicker && <div className={s.kicker}>{kicker}</div>}
        <h2 className={s.eventTitle}>{title}</h2>
        <div className={s.eventMeta}>{formatWhen(startsAt, endsAt ?? undefined)}</div>
        {place && <div className={s.eventMeta}><MapPin size={14} /> {place}</div>}
      </div>
    </section>
  );
}

export function Backdrop({ hero }: { hero: string | null }) {
  return (
    <div className={s.backdrop} aria-hidden="true">
      {hero && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={hero} alt="" className={s.backdropImg} />
      )}
      <div className={s.backdropVeil} />
    </div>
  );
}
