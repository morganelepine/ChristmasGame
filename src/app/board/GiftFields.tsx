import { PLACEHOLDER_OPTION, SelectField } from "@/components/SelectField";
import type { BoardPlayer } from "@/lib/boardTypes";

type Props = {
    players: BoardPlayer[];
    value: string;
    onChange: (id: string) => void;
};

const playerOption = (player: BoardPlayer) => ({
    value: player.id,
    label: `${player.name} (cadeau n° ${player.gift})`,
});

// Who swaps with whom, as soon as it is known. The box stays so that screen readers
// announce the change.
export const SwapPreview = ({
    a,
    b,
}: {
    a: BoardPlayer | undefined;
    b: BoardPlayer | null | undefined;
}) => (
    <p role="status" className="text-lg font-semibold empty:hidden">
        {a && b && `${a.name} échange avec ${b.name}`}
    </p>
);

// Whose gift the team moves; nothing to ask when it has one member.
export const MemberField = ({ players, value, onChange }: Props) =>
    players.length > 1 && (
        <SelectField
            label="Qui est visé·e dans l'équipe ?"
            value={value}
            options={players.map(playerOption)}
            onChange={onChange}
        />
    );

export const PlayerField = ({
    label,
    players,
    value,
    onChange,
}: Props & { label: string }) => (
    <SelectField
        label={label}
        value={value}
        options={[PLACEHOLDER_OPTION, ...players.map(playerOption)]}
        onChange={onChange}
    />
);
