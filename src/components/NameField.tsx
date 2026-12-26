import { TextField } from "./TextField";

export function NameField({
    value,
    onChange,
}: {
    value: string;
    onChange: (name: string) => void;
}) {
    return (
        <TextField
            label="Votre prénom ou surnom"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            maxLength={30}
            enterKeyHint="go"
            required
            // `required` alone accepts a name made only of spaces.
            pattern=".*\S.*"
            title="Entrez votre prénom ou un surnom"
        />
    );
}
