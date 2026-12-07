import { useEffect, useState } from "react";

const LIMITS = {
  amount: { min: 1, max: 100_00_00_000 },
  rate: { min: 0.01, max: 50 },
  years: { min: 1, max: 40 },
};

const EMPTY_ERRORS = { amount: "", rate: "", years: "" };

function formatINR(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function parseNumber(value) {
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function validateField(name, raw) {
  const value = parseNumber(raw);
  const label =
    name === "amount"
      ? "Loan amount"
      : name === "rate"
        ? "Interest rate"
        : "Loan tenure";

  if (value === null) return `${label} is required.`;
  if (Number.isNaN(value)) return `Enter a valid ${label.toLowerCase()}.`;
  if (value < 0) return `${label} cannot be negative.`;
  if (value === 0) return `${label} must be greater than 0.`;

  const { min, max } = LIMITS[name];
  if (value < min || value > max) {
    if (name === "amount") {
      return `Enter an amount between ${formatINR(min)} and ${formatINR(max)}.`;
    }
    if (name === "rate") {
      return `Enter a rate between ${min}% and ${max}%.`;
    }
    return `Enter a tenure between ${min} and ${max} years.`;
  }

  return "";
}

function validateAll(fields) {
  return {
    amount: validateField("amount", fields.amount),
    rate: validateField("rate", fields.rate),
    years: validateField("years", fields.years),
  };
}

function calculateEmi(principal, annualRate, years) {
  const monthlyRate = annualRate / 12 / 100;
  const months = years * 12;
  const growth = (1 + monthlyRate) ** months;
  const emi = (principal * monthlyRate * growth) / (growth - 1);
  const totalPayment = emi * months;
  const totalInterest = totalPayment - principal;

  return { emi, totalInterest, totalPayment, months };
}

function sanitizeNumeric(value, { decimals }) {
  if (value === "") return "";
  const pattern = decimals ? /^\d*\.?\d{0,2}$/ : /^\d*$/;
  return pattern.test(value) ? value : null;
}

function Field({
  id,
  label,
  prefix,
  suffix,
  value,
  error,
  touched,
  onChange,
  onBlur,
  inputMode,
  placeholder,
}) {
  const showError = touched && error;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        {prefix ? (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-sm font-medium text-slate-500">
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          name={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={onChange}
          onBlur={onBlur}
          aria-invalid={showError ? "true" : "false"}
          aria-describedby={showError ? `${id}-error` : undefined}
          className={`w-full rounded-xl border bg-white py-3 text-base text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4 ${
            prefix ? "pl-9" : "pl-4"
          } ${suffix ? "pr-16" : "pr-4"} ${
            showError
              ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
              : "border-slate-200 focus:border-indigo-500 focus:ring-indigo-100"
          }`}
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-sm font-medium text-slate-500">
            {suffix}
          </span>
        ) : null}
      </div>
      {showError ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-rose-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ResultCard({ label, value, emphasis = false }) {
  return (
    <div
      className={`rounded-2xl px-4 py-4 sm:px-5 ${
        emphasis
          ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/25"
          : "bg-slate-50 text-slate-900 ring-1 ring-slate-200"
      }`}
    >
      <p className={`text-sm ${emphasis ? "text-indigo-100" : "text-slate-500"}`}>{label}</p>
      <p className={`mt-1 text-xl font-semibold tracking-tight sm:text-2xl ${emphasis ? "text-white" : "text-slate-900"}`}>
        {value}
      </p>
    </div>
  );
}

export default function LoanEmiCalculator() {
  const [amount, setAmount] = useState("1000000");
  const [rate, setRate] = useState("8.5");
  const [years, setYears] = useState("20");
  const [touched, setTouched] = useState({ amount: false, rate: false, years: false });
  const [errors, setErrors] = useState(EMPTY_ERRORS);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const nextErrors = validateAll({ amount, rate, years });
    setErrors(nextErrors);

    const hasError = Object.values(nextErrors).some(Boolean);
    if (hasError) {
      setResult(null);
      return;
    }

    setResult(
      calculateEmi(Number(amount), Number(rate), Number(years)),
    );
  }, [amount, rate, years]);

  function markTouched(field) {
    setTouched((current) => ({ ...current, [field]: true }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setTouched({ amount: true, rate: true, years: true });
  }

  const interestShare =
    result && result.totalPayment > 0
      ? Math.min(100, Math.max(0, (result.totalInterest / result.totalPayment) * 100))
      : 0;

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-xl">
        <section className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-200/80 ring-1 ring-slate-200">
          <header className="bg-indigo-600 px-5 py-6 text-white sm:px-8 sm:py-8">
            <p className="text-sm font-medium text-indigo-100">Home loan planner</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Loan EMI Calculator
            </h1>
            <p className="mt-2 max-w-md text-sm leading-6 text-indigo-100">
              Estimate your monthly instalment, total interest, and the full amount you will repay.
            </p>
          </header>

          <form onSubmit={handleSubmit} noValidate className="space-y-5 px-5 py-6 sm:px-8 sm:py-8">
            <Field
              id="amount"
              label="Loan Amount"
              prefix="₹"
              value={amount}
              error={errors.amount}
              touched={touched.amount}
              placeholder="10,00,000"
              inputMode="decimal"
              onChange={(event) => {
                const next = sanitizeNumeric(event.target.value, { decimals: true });
                if (next !== null) setAmount(next);
              }}
              onBlur={() => markTouched("amount")}
            />
            <Field
              id="rate"
              label="Annual Interest Rate"
              suffix="%"
              value={rate}
              error={errors.rate}
              touched={touched.rate}
              placeholder="8.5"
              inputMode="decimal"
              onChange={(event) => {
                const next = sanitizeNumeric(event.target.value, { decimals: true });
                if (next !== null) setRate(next);
              }}
              onBlur={() => markTouched("rate")}
            />
            <Field
              id="years"
              label="Loan Tenure"
              suffix="Years"
              value={years}
              error={errors.years}
              touched={touched.years}
              placeholder="20"
              inputMode="numeric"
              onChange={(event) => {
                const next = sanitizeNumeric(event.target.value, { decimals: false });
                if (next !== null) setYears(next);
              }}
              onBlur={() => markTouched("years")}
            />

            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
            >
              Calculate EMI
            </button>
          </form>

          <div className="border-t border-slate-100 px-5 py-6 sm:px-8 sm:py-8">
            {result ? (
              <div className="space-y-4">
                <ResultCard label="Monthly EMI" value={formatINR(result.emi)} emphasis />
                <div className="grid gap-3 sm:grid-cols-2">
                  <ResultCard label="Total Interest Payable" value={formatINR(result.totalInterest)} />
                  <ResultCard label="Total Payment" value={formatINR(result.totalPayment)} />
                </div>

                <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Principal</span>
                    <span>Interest</span>
                  </div>
                  <div className="flex h-2.5 overflow-hidden rounded-full bg-amber-400">
                    <div
                      className="h-full bg-indigo-600"
                      style={{ width: `${100 - interestShare}%` }}
                    />
                  </div>
                  <p className="mt-3 text-sm text-slate-600">
                    {result.months} monthly payments · Principal {formatINR(Number(amount))}
                  </p>
                </div>
              </div>
            ) : (
              <p className="rounded-2xl bg-slate-50 px-4 py-5 text-sm leading-6 text-slate-600 ring-1 ring-slate-200">
                Enter a loan amount, interest rate, and tenure above 0 to see your EMI.
              </p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
