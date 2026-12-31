// Checks that a course's phrase topic follows the Devanagari topic phrase for
// phrase. A source phrase is answered by one card, or by a masculine card
// directly followed by its feminine counterpart.

const PAIR_SUFFIXES = [
    [' (man speaking)', ' (woman speaking)'],
    [' (to a man)', ' (to a woman)'],
];

export function localizeNote(note, substitutions) {
    const names = Object.keys(substitutions);
    if (!names.length)
        return note;
    return note.replace(new RegExp(`\\b(${names.join('|')})\\b`, 'g'),
        name => substitutions[name]);
}

// Returns a description of the first mismatch, or null when the topic mirrors
// the source.
export function findMirrorProblem(source, target, substitutions = {}) {
    let at = 0;
    for (const {note} of source) {
        const expected = localizeNote(note, substitutions);
        const card = target[at];
        if (card?.note === expected) {
            at += 1;
            continue;
        }
        const pair = PAIR_SUFFIXES.find(([first]) => card?.note === expected + first);
        if (!pair)
            return `expected "${expected}", found "${card?.note}"`;
        const second = target[at + 1];
        if (second?.note !== expected + pair[1])
            return `expected "${expected}${pair[1]}", found "${second?.note}"`;
        if (second.slug !== `${card.slug}f`)
            return `slug of "${second.note}" must be ${card.slug}f, found ${second.slug}`;
        at += 2;
    }
    return at < target.length ? `extra phrase "${target[at].note}"` : null;
}
