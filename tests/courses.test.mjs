import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {COURSES, DEFAULT_COURSE, exportCourseId, recallModeLabel, resolveCourse}
    from '../js/courses.js';

const ids = Object.keys(COURSES);

test('RegistersThreeCourses', () => {
    assert.deepEqual(ids.sort(), ['devanagari', 'hebrew', 'russian']);
});

test('EveryIdResolvesToItsOwnEntry', () => {
    for (const id of ids)
        assert.equal(resolveCourse(id).id, id);
});

test('UnknownOrMissingIdFallsBackToDevanagari', () => {
    assert.equal(DEFAULT_COURSE, 'devanagari');
    assert.equal(resolveCourse('klingon').id, 'devanagari');
    assert.equal(resolveCourse(undefined).id, 'devanagari');
    assert.equal(resolveCourse(null).id, 'devanagari');
    assert.equal(resolveCourse('').id, 'devanagari');
});

test('EntriesCarryAllShellFields', () => {
    for (const course of Object.values(COURSES)) {
        for (const key of ['page', 'dataFile', 'wordsFile', 'title', 'tagline', 'progressKey',
            'language', 'flag'])
            assert.ok(course[key], `${course.id} lacks ${key}`);
    }
});

test('ProgressKeysDataFilesAndPagesAreUnique', () => {
    for (const key of ['progressKey', 'dataFile', 'wordsFile', 'page', 'flag']) {
        const values = Object.values(COURSES).map(c => c[key]);
        assert.equal(new Set(values).size, values.length, `duplicate ${key}`);
    }
});

test('DevanagariEntryKeepsLegacyValues', () => {
    const course = COURSES.devanagari;
    assert.equal(course.progressKey, 'devanagari.progress');
    assert.equal(course.dataFile, 'characters.json');
    assert.equal(course.wordsFile, 'words.json');
    assert.equal(course.page, './');
    assert.ok(!course.rtl);
});

test('OnlyHebrewIsRightToLeft', () => {
    assert.equal(COURSES.hebrew.rtl, true);
    assert.ok(!COURSES.russian.rtl);
});

test('OnlyRussianShowsTheReadingFirst', () => {
    assert.equal(COURSES.russian.readingFirst, true);
    assert.ok(!COURSES.devanagari.readingFirst);
    assert.ok(!COURSES.hebrew.readingFirst);
});

test('AudioBlocksNameAVoiceAndADirectory', () => {
    for (const course of Object.values(COURSES)) {
        if (!course.audio)
            continue;
        assert.match(course.audio.lang, /^[a-z]{2}$/, `${course.id} audio lang`);
        assert.match(course.audio.dir, /^audio\/[a-z]+\/$/, `${course.id} audio dir`);
    }
    const dirs = Object.values(COURSES).filter(c => c.audio).map(c => c.audio.dir);
    assert.equal(new Set(dirs).size, dirs.length);
});

test('EveryCourseHasItsVoice', () => {
    assert.equal(COURSES.devanagari.audio.lang, 'ne');
    assert.equal(COURSES.russian.audio.lang, 'ru');
    assert.equal(COURSES.hebrew.audio.lang, 'iw');
});

test('ServiceWorkerCachesTheClipsOfEveryCourse', async () => {
    const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
    const dirs = /AUDIO_DIRS = \[(.*?)\]/s.exec(worker)[1];
    for (const {audio} of Object.values(COURSES)) {
        assert.ok(worker.includes(`'./${audio.dir}manifest.json'`), `${audio.dir} manifest`);
        assert.ok(dirs.includes(`'./${audio.dir}'`), `${audio.dir} clips`);
    }
});

test('RecallModeLabelIsUnchangedForDevanagari', () => {
    assert.equal(recallModeLabel('say', COURSES.devanagari), 'English → Nepali');
    assert.equal(recallModeLabel('read', COURSES.devanagari), 'Nepali → English');
});

test('RecallModeLabelNamesTheCourseLanguage', () => {
    assert.equal(recallModeLabel('say', COURSES.russian), 'English → Russian');
    assert.equal(recallModeLabel('read', COURSES.russian), 'Russian → English');
    assert.equal(recallModeLabel('say', COURSES.hebrew), 'English → Hebrew');
    assert.equal(recallModeLabel('read', COURSES.hebrew), 'Hebrew → English');
});

test('UnknownModeReadsAsRead', () => {
    assert.equal(recallModeLabel(undefined, COURSES.russian), 'Russian → English');
});

test('ExportWithoutCourseFieldIsDevanagari', () => {
    assert.equal(exportCourseId({chars: {}}), 'devanagari');
    assert.equal(exportCourseId(null), 'devanagari');
    assert.equal(exportCourseId({course: 'hebrew'}), 'hebrew');
});
