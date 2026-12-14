export function ErrorMessage({ message }: { message: string | null }) {
    return (
        <p
            role="alert"
            className="min-h-6 font-semibold text-berry-300 empty:min-h-0"
        >
            {message}
        </p>
    );
}
