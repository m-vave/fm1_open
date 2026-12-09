/* SPDX-License-Identifier: GPL-3.0-only WITH GPL-3.0-linking-exception */
#ifndef FM1_SCALE_H
#define FM1_SCALE_H
#include <stdint.h>

/* The scale list and intervals follow the Roland MC-101 "List of scales", minus
 * Chromatic, which cannot fit on the black keys. One scale serves every melodic
 * track. On SEQ the black keys pick its notes: the two outermost keys shift the
 * octave window, and the scale occupies the middle keys centred between them.
 * Nine middle keys bound the scale size. */
enum { SCALE_BLACK_KEYS = 11, SCALE_MAX_NOTES = SCALE_BLACK_KEYS - 2,
       SCALE_OCTAVE_LIMIT = 4, SCALE_BASE_NOTE = 60 };
struct scale {
    const char *name;
    uint8_t count, interval[SCALE_MAX_NOTES];
};
static const struct scale scales[] = {
    {"MINOR", 7, {0, 2, 3, 5, 7, 8, 10}},
    {"MAJOR", 7, {0, 2, 4, 5, 7, 9, 11}},
    {"DORIAN", 7, {0, 2, 3, 5, 7, 9, 10}},
    {"PHRYGIAN", 7, {0, 1, 3, 5, 7, 8, 10}},
    {"LYDIAN", 7, {0, 2, 4, 6, 7, 9, 11}},
    {"MIXOLYD", 7, {0, 2, 4, 5, 7, 9, 10}},
    {"LOCRIAN", 7, {0, 1, 3, 5, 6, 8, 10}},
    {"MIN PENT", 5, {0, 3, 5, 7, 10}},
    {"MIN BLUES", 6, {0, 3, 5, 6, 7, 10}},
    {"BEBOP MIN", 8, {0, 2, 3, 4, 5, 7, 9, 10}},
    {"HARM MIN", 7, {0, 2, 3, 5, 7, 8, 11}},
    {"MEL MIN", 7, {0, 2, 3, 5, 7, 9, 11}},
    {"MAJ PENT", 5, {0, 2, 4, 7, 9}},
    {"MAJ BLUES", 6, {0, 2, 3, 4, 7, 9}},
    {"BEBOP MAJ", 8, {0, 2, 4, 5, 7, 8, 9, 11}},
    {"ALTERED", 7, {0, 1, 3, 4, 6, 8, 10}},
    {"WHOLE TN", 6, {0, 2, 4, 6, 8, 10}},
    {"DIM W-H", 8, {0, 2, 3, 5, 6, 8, 9, 11}},
    {"DIM H-W", 8, {0, 1, 3, 4, 6, 7, 9, 10}},
    {"GYPSY MIN", 7, {0, 2, 3, 6, 7, 8, 11}},
    {"ROMAN MIN", 7, {0, 2, 3, 6, 7, 9, 10}},
    {"SPANISH 8", 8, {0, 1, 3, 4, 5, 6, 8, 10}},
    {"BHAIRAV", 7, {0, 1, 4, 5, 7, 8, 11}},
    {"MARVA", 7, {0, 1, 4, 6, 7, 9, 11}},
    {"PURVI", 7, {0, 1, 4, 6, 7, 8, 11}},
    {"TODI", 7, {0, 1, 3, 6, 7, 8, 11}},
    {"ARABIC", 7, {0, 2, 4, 5, 6, 8, 10}},
    {"EGYPTIAN", 5, {0, 2, 5, 7, 10}},
    {"CHINESE", 5, {0, 4, 6, 7, 11}},
    {"PELOG", 5, {0, 1, 3, 7, 8}},
    {"HIRAJOSHI", 5, {0, 2, 3, 7, 8}},
    {"MIYAKOBU", 5, {0, 1, 5, 7, 8}},
    {"RYUKYU", 5, {0, 4, 5, 7, 11}},
};
enum { SCALE_COUNT = sizeof scales / sizeof scales[0], SCALE_DEFAULT = 1 /* MAJOR */ };

/* Black keys left to right, as panel key indices. */
static const uint8_t scale_black_keys[SCALE_BLACK_KEYS] = {1, 3, 5, 8, 10, 13, 15, 17, 20, 22, 25};

static inline int scale_black_slot(unsigned key)
{
    for (unsigned i = 0; i < SCALE_BLACK_KEYS; ++i)
        if (scale_black_keys[i] == key) return (int)i;
    return -1;
}
/* Scale degree played by a black-key slot, or -1 for octave keys and unused keys. */
static inline int scale_degree(const struct scale *s, int slot)
{
    int degree = slot - 1 - (SCALE_MAX_NOTES - s->count) / 2;
    return slot >= 1 && slot <= SCALE_MAX_NOTES && degree >= 0 && degree < s->count ? degree : -1;
}
/* Octave 0 puts the root in the octave starting at middle C. */
static inline unsigned scale_note(const struct scale *s, unsigned root, int octave, unsigned degree)
{
    int note = SCALE_BASE_NOTE + (int)root + octave * 12 + s->interval[degree];
    return (unsigned)(note < 0 ? 0 : note > 127 ? 127 : note);
}
/* Spare middle keys beside the octave keys add the scale's last note one
 * octave down (left) and its root one octave up (right). Returns -1 if the
 * slot is an octave key, unused, or occupied by the scale itself. */
static inline int scale_key_note(const struct scale *s, unsigned root, int octave, int slot)
{
    int degree = scale_degree(s, slot);
    if (degree >= 0) return (int)scale_note(s, root, octave, (unsigned)degree);
    if (slot == 1) return (int)scale_note(s, root, octave - 1, (unsigned)s->count - 1);
    if (slot == SCALE_MAX_NOTES) return (int)scale_note(s, root, octave + 1, 0);
    return -1;
}
static inline uint32_t scale_key_mask(const struct scale *s)
{
    uint32_t bits = 0;
    for (unsigned slot = 0; slot < SCALE_BLACK_KEYS; ++slot)
        if (scale_key_note(s, 0, 0, (int)slot) >= 0) bits |= 1U << scale_black_keys[slot];
    return bits;
}
#endif
