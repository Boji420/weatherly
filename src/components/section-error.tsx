// The error state every weather section uses: the Bulgarian message and a
// retry button. One section failing shows this in its own place; the rest of
// the page keeps working.

type Props = { message: string; onRetry: () => void }

export function SectionError({ message, onRetry }: Props) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <span>{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="font-medium underline underline-offset-4"
      >
        Опитайте отново
      </button>
    </div>
  )
}
