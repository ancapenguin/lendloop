// Shared class names for the LendLoop interface.
// White background, one ink color, light gray rules, black primary actions.

export const container = "mx-auto w-full max-w-[1100px] px-5 sm:px-8";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A56DB]";

const buttonBase = `inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

export const buttonPrimary = `${buttonBase} h-9 rounded-lg bg-[#121317] px-4 text-sm text-white hover:bg-[#2E3036]`;
export const buttonSecondary = `${buttonBase} h-9 rounded-lg border border-[#D1D5DB] bg-white px-4 text-sm text-[#121317] hover:border-[#121317]`;

export const buttonPrimarySmall = `${buttonBase} h-8 rounded-md bg-[#121317] px-3 text-sm text-white hover:bg-[#2E3036]`;
export const buttonSecondarySmall = `${buttonBase} h-8 rounded-md border border-[#D1D5DB] bg-white px-3 text-sm text-[#121317] hover:border-[#121317]`;
export const buttonDangerSmall = `${buttonBase} h-8 rounded-md bg-[#B42318] px-3 text-sm text-white hover:bg-[#912018]`;
export const buttonDangerOutlineSmall = `${buttonBase} h-8 rounded-md border border-[#D1D5DB] bg-white px-3 text-sm text-[#B42318] hover:border-[#B42318]`;
export const buttonQuietSmall = `${buttonBase} h-8 rounded-md px-2 text-sm text-[#45474D] hover:text-[#121317]`;

export const fieldLabel = "mb-1.5 block text-sm font-medium text-[#121317]";
export const fieldInput =
  "block w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2 text-[15px] text-[#121317] placeholder:text-[#8A8D94] focus:border-[#1A56DB] focus:outline-none focus:ring-2 focus:ring-[#1A56DB]/20";

export const pageTitle =
  "text-[28px] font-medium leading-tight tracking-[-0.01em] text-[#121317] sm:text-[32px]";
export const sectionTitle = "text-lg font-medium text-[#121317]";
export const metaText = "text-sm text-[#45474D]";
export const mutedText = "text-sm text-[#6B6E76]";

export const listFrame = "divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]";
export const emptyState = "border-y border-[#E5E7EB] py-10 text-[15px] text-[#45474D]";
export const loadingState = "border-y border-[#E5E7EB] py-10 text-[15px] text-[#6B6E76]";

export const errorNotice =
  "rounded-lg bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]";

export function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}
