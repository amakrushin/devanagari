import test from 'node:test';
import assert from 'node:assert/strict';
import {findMirrorProblem, localizeNote} from './phrase-mirror.mjs';

const source = [{note: 'I am lost'}, {note: 'where is it?'}];
const place = {note: 'where is it?', slug: 'pwhere'};
const man = {note: 'I am lost (man speaking)', slug: 'plost'};
const woman = {note: 'I am lost (woman speaking)', slug: 'plostf'};

test('SingleCardsMirrorTheSource', () => {
    assert.equal(findMirrorProblem(source, [{note: 'I am lost', slug: 'plost'}, place]), null);
});

test('BothPairKindsMirrorTheSource', () => {
    assert.equal(findMirrorProblem(source, [man, woman, place]), null);
    assert.equal(findMirrorProblem(source, [
        man, woman,
        {note: 'where is it? (to a man)', slug: 'pwhere'},
        {note: 'where is it? (to a woman)', slug: 'pwheref'},
    ]), null);
});

test('HalfAPairIsReported', () => {
    assert.match(findMirrorProblem(source, [man, place]), /woman speaking/);
    assert.match(findMirrorProblem(source, [woman, place]), /expected "I am lost"/);
});

test('MixedPairKindsAreReported', () => {
    const addressed = {note: 'I am lost (to a woman)', slug: 'plostf'};
    assert.match(findMirrorProblem(source, [man, addressed, place]), /woman speaking/);
});

test('FeminineCardFirstIsReported', () => {
    assert.ok(findMirrorProblem(source, [woman, man, place]));
});

test('FeminineSlugMustExtendTheMasculineOne', () => {
    assert.match(findMirrorProblem(source, [man, {...woman, slug: 'pother'}, place]), /plostf/);
});

test('MissingAndExtraPhrasesAreReported', () => {
    assert.match(findMirrorProblem(source, [man, woman]), /where is it/);
    assert.match(findMirrorProblem(source, []), /I am lost/);
    assert.match(findMirrorProblem(source, [man, woman, place, place]), /extra phrase/);
});

test('SubstitutionsMatchWholeWords', () => {
    const table = {nepal: 'russia', nepali: 'russian', 'dal bhat': 'borscht'};
    assert.equal(localizeNote('I speak a little nepali', table), 'I speak a little russian');
    assert.equal(localizeNote('how do you like nepal?', table), 'how do you like russia?');
    assert.equal(localizeNote('one plate of dal bhat please', table),
        'one plate of borscht please');
    assert.equal(localizeNote('unchanged nepal', {}), 'unchanged nepal');
});
