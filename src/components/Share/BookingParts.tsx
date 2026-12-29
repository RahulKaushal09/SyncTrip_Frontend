import React from "react";
import { Minus, Plus } from "lucide-react";
import type { EventPass, EventQuestion } from "@/types";
import { isLowStock, leadPass, leftLabel, passReserve, passesLeft, deadlineLabel } from "./shareFormat";
import b from "./BookingPage.module.css";

/** Pieces of the booking page: one ticket row, one question, a labelled box. */

export const rupees = (n: number) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
export const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

export const answered = (q: EventQuestion, v: unknown) => {
  if (q.type === "yes_no") return typeof v === "boolean";
  if (Array.isArray(v)) return v.length > 0;
  return v != null && String(v).trim() !== "";
};

export function Bad({ children, id }: { children: React.ReactNode; id?: string }) {
  return <p role="alert" id={id} className={b.bad}>{children}</p>;
}

/** A label, a box and its error. `pre` sits inside the box, before the text. */
export function Field({ id, label, error, pre, hint, ...input }: {
  id: string; label: string; error?: string | false; pre?: string; hint?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={b.field}>
      <label htmlFor={id}>{label}</label>
      <span className={b.box} data-bad={!!error}>
        {pre && <b>{pre}</b>}
        <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-bad` : undefined} {...input} />
      </span>
      {error && <Bad id={`${id}-bad`}>{error}</Bad>}
      {hint && <p className={b.hint}>{hint}</p>}
    </div>
  );
}

/** Pick one (or several) of a few answers. */
export function Choices({ label, options, isOn, onPick, error, hint, required = true }: {
  label: string; options: string[]; isOn: (o: string) => boolean; onPick: (o: string) => void; error?: string | false; hint?: string | null; required?: boolean;
}) {
  return (
    <div className={b.field}>
      <span className={b.label}>{label}{!required && <i> (optional)</i>}</span>
      {hint && <p className={b.hint}>{hint}</p>}
      <div role="group" aria-label={label} className={b.choices}>
        {options.map((o) => <button key={o} type="button" aria-pressed={isOn(o)} data-bad={!!error} onClick={() => onPick(o)}>{o}</button>)}
      </div>
      {error && <Bad>{error}</Bad>}
    </div>
  );
}

export function QuestionField({ q, value, onChange, error }: { q: EventQuestion; value: unknown; onChange: (v: unknown) => void; error: boolean }) {
  const id = `bk-q-${q.id}`;
  const label = `${q.label}${q.required ? "" : " (optional)"}`;
  const bad = error && "Please answer this.";
  const text = value == null ? "" : String(value);
  if (q.type === "short_text" || q.type === "number") {
    return (
      <Field
        id={id} label={label} error={bad} hint={q.helpText ?? undefined} value={text} maxLength={200}
        inputMode={q.type === "number" ? "decimal" : undefined}
        onChange={(e) => onChange(q.type === "number" ? e.target.value.replace(/[^\d.]/g, "") : e.target.value)}
      />
    );
  }
  if (q.type === "long_text") {
    return (
      <div className={b.field}>
        <label htmlFor={id}>{label}</label>
        {q.helpText && <p className={b.hint}>{q.helpText}</p>}
        <span className={b.box} data-bad={error}><textarea id={id} rows={3} value={text} maxLength={1000} aria-invalid={error} onChange={(e) => onChange(e.target.value)} /></span>
        {bad && <Bad>{bad}</Bad>}
      </div>
    );
  }
  const common = { label: q.label, hint: q.helpText, error: bad, required: q.required };
  if (q.type === "yes_no") {
    return <Choices {...common} options={["Yes", "No"]} isOn={(o) => value === (o === "Yes")} onPick={(o) => onChange(o === "Yes")} />;
  }
  if (q.type === "single_choice") {
    return <Choices {...common} options={q.options} isOn={(o) => value === o} onPick={onChange} />;
  }
  const picked = Array.isArray(value) ? (value as string[]) : [];
  return <Choices {...common} options={q.options} isOn={(o) => picked.includes(o)} onPick={(o) => onChange(picked.includes(o) ? picked.filter((x) => x !== o) : [...picked, o])} />;
}

/** "Add", then minus / number / plus. */
export function Stepper({ value, min = 0, max, onChange, label }: { value: number; min?: number; max: number; onChange: (v: number) => void; label: string }) {
  if (value === 0 && max <= 0) return <span className={b.hint}>Your booking is full</span>;
  if (value === 0) return <button type="button" className={b.add} aria-label={`Add ${label}`} onClick={() => onChange(1)}>Add</button>;
  return (
    <div className={b.stepper}>
      <button type="button" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`One less ${label}`}><Minus size={18} strokeWidth={2.4} /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`One more ${label}`}><Plus size={18} strokeWidth={2.4} /></button>
    </div>
  );
}

type Stock = { capacity?: number | null; seatsLeft?: number | null };
export const canBuy = (p: EventPass, event: Stock) => p.state === "on_sale" && passesLeft(p, event) !== 0;

/** One ticket type that can be bought. */
export function PassRow({ p, passes, event, qty, max, now, onChange }: {
  p: EventPass; passes: EventPass[]; event: Stock; qty: number; max: number; now: number | null; onChange: (v: number) => void;
}) {
  const left = passesLeft(p, event);
  const low = isLowStock(left);
  // "then ₹499" only on the cheapest ticket for that many people, where it is true.
  const lead = leadPass(passes.filter((x) => x.admits === p.admits), event);
  const next = low && lead?.pass.id === p.id ? lead.next : null;
  const ends = p.salesEndAt && now != null ? deadlineLabel(p.salesEndAt, now) : null;
  const later = passReserve(p);
  const text = p.description?.trim() ?? "";
  const long = text.length > 110 || p.highlights.length > 0;
  return (
    <article className={b.pass} data-on={qty > 0}>
      <div className={b.passMain}>
        {p.imageUrl && (
          <a href={p.imageFullUrl || p.imageUrl} target="_blank" rel="noopener" className={b.passPhoto} aria-label={`See the photo of ${p.name}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- CDN, already sized */}
            <img src={p.imageUrl} alt="" />
          </a>
        )}
        <div className={b.passText}>
          <h3>{p.name}</h3>
          <span>For {people(p.admits)}</span>
          {left != null && <span className={b.left} data-low={low}>{leftLabel(left)}{next ? `, then ${rupees(next.price)}` : ""}</span>}
          {ends && <span className={b.left} data-low="true">Ends {ends}</span>}
        </div>
        <div className={b.passPrice}>
          <b>{p.price === 0 ? "Free" : rupees(later ? later.total : p.price)}</b>
          {later ? <span>{later.per ? `total ${later.per}` : "total"}<br />Pay {rupees(p.price)} now</span> : p.wasPrice ? <s>{rupees(p.wasPrice)}</s> : null}
        </div>
        <div className={b.passPick}><Stepper value={qty} max={max} onChange={onChange} label={p.name} /></div>
      </div>
      {text && !long && <p className={b.passNote}><Linkified text={text} /></p>}
      {long && (
        <details className={b.passMore}>
          <summary>What&apos;s included</summary>
          {text && <p><Linkified text={text} /></p>}
          {p.highlights.length > 0 && <ul>{p.highlights.map((h) => <li key={h}><Linkified text={h} /></li>)}</ul>}
        </details>
      )}
    </article>
  );
}

/** Plain text with http(s) links made clickable (YouTube, Drive…). */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part.replace(/[).,!?]+$/, "")} target="_blank" rel="noopener noreferrer nofollow" className={b.inlineLink}>
            {part}
          </a>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}
