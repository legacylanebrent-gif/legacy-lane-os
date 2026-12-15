import { useToast } from "@/components/ui/use-toast";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
} from "@/components/ui/toast";

export function Toaster() {
  const { toasts, dismiss } = useToast();

  return (
    // pointer-events-none so the overlay never blocks taps on the page behind it;
    // each toast is pointer-events-auto so it can still be closed or swiped.
    <ToastProvider className="pointer-events-none fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse gap-2 p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]">
      {toasts.map(function ({ id, title, description, action, open, onOpenChange, duration, ...props }) {
        return (
          <Toast key={id} data-state={open ? "open" : "closed"} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose
              onClick={() => dismiss(id)}
              aria-label="Dismiss"
              className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            />
          </Toast>
        );
      })}
    </ToastProvider>
  );
}