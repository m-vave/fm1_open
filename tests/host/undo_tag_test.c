/* SPDX-License-Identifier: GPL-3.0-only WITH GPL-3.0-linking-exception */
/* Adjacent edit identities must be distinct on both sides of the 400 ms grouping boundary.
 * Uses the simulator's real block clock. No production or timing hooks. */
#include "internal.h"
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
void sim_boot(unsigned clear);
const float *sim_render(void);
uint32_t fm1_millis(void);

static unsigned failures, cases, elapsed_ms, index_no, reverse;
static const char *kind;
#define CHECK(c) do { if (!(c)) { \
    printf("FAIL %s index=%u reversed=%u ms=%u line=%d %s\n", \
        kind, index_no, reverse, elapsed_ms, __LINE__, #c); ++failures; } } while (0)

struct delay { unsigned lead, blocks, ms; };
static const struct delay delays[] = {
    {0, 0, 0}, {0, 35, 101}, {0, 138, 400}, {1, 138, 401}, {0, 345, 1001}
};
static void ticks(unsigned n) { while (n--) (void)sim_render(); }
static void fresh(const char *name, unsigned idx, unsigned rev, const struct delay *d)
{
    ++cases;
    kind = name;
    index_no = idx;
    reverse = rev;
    elapsed_ms = d->ms;
    sim_boot(1);
    ticks(d->lead);
}
static void wait_blocks(const struct delay *d)
{
    uint32_t t = fm1_millis();
    ticks(d->blocks);
    CHECK(fm1_millis() - t == d->ms);
}
static unsigned send_value(unsigned track, unsigned par)
{ uint8_t s[2]; groove_sends_get(track,s); return s[par]; }
static unsigned lfo_value(unsigned track, unsigned par)
{ uint8_t l[4]; groove_lfo_copy(track,l); return l[par]; }
static unsigned velocity(unsigned step)
{ struct groove_step s; groove_sequence_read(0,step,&s,1); return s.velocity; }

static void sends_and_lfo(unsigned i, unsigned rev, const struct delay *d)
{
    /* All 16 send indices previously collided with LFO indices on tracks 1-4. */
    unsigned a=i/2, p=i%2, b=i/4, q=i%4;
    fresh("send/lfo",i,rev,d);
    CHECK(groove_source_set(b,GROOVE_303)==0);
    groove_edit_forget_history();
    unsigned s=send_value(a,p), l=lfo_value(b,q);
    int ds=s ? -1:1, dl=l ? -1:1;
    if (rev) groove_lfo_edit(b,q,dl); else groove_sends_edit(a,p,ds);
    wait_blocks(d);
    if (rev) groove_sends_edit(a,p,ds); else groove_lfo_edit(b,q,dl);
    unsigned sn=send_value(a,p), ln=lfo_value(b,q);
    CHECK(sn!=s && ln!=l);
    CHECK(groove_edit_undo()==0);
    CHECK(send_value(a,p)==(rev?s:sn) && lfo_value(b,q)==(rev?ln:l));
    CHECK(groove_edit_undo()==0);
    CHECK(send_value(a,p)==sn && lfo_value(b,q)==ln);
}
static void clear_and_source(unsigned i, unsigned rev, const struct delay *d)
{
    /* Track 1 steps 1-8 used to alias the source selector on tracks 1-8. */
    fresh("clear/source",i,rev,d);
    CHECK(groove_source_set(i,GROOVE_303)==0);
    struct groove_step s={62,93,0};
    groove_sequence_replace(0,i,&s,1);
    CHECK(velocity(i)==93);
    groove_edit_forget_history();
    if (rev) CHECK(groove_source_set(i,GROOVE_PLUCK)==0);
    else CHECK(groove_edit_clear(0,i,0)==0);
    wait_blocks(d);
    if (rev) CHECK(groove_edit_clear(0,i,0)==0);
    else CHECK(groove_source_set(i,GROOVE_PLUCK)==0);
    CHECK(velocity(i)==0 && groove_source_type(i)==GROOVE_PLUCK);
    CHECK(groove_edit_undo()==0);
    CHECK(velocity(i)==(rev?93U:0U) && groove_source_type(i)==(rev?GROOVE_PLUCK:GROOVE_303));
    CHECK(groove_edit_undo()==0);
    CHECK(velocity(i)==0 && groove_source_type(i)==GROOVE_PLUCK);
}
static void repeated(unsigned i, const struct delay *d)
{
    fresh("same-control",i,0,d);
    CHECK(groove_source_set(0,GROOVE_303)==0);
    groove_edit_forget_history();
    unsigned start=i?lfo_value(0,0):send_value(0,0);
    int change=start>=2?-1:1;
    if(i) groove_lfo_edit(0,0,change); else groove_sends_edit(0,0,change);
    unsigned first=i?lfo_value(0,0):send_value(0,0);
    wait_blocks(d);
    if(i) groove_lfo_edit(0,0,change); else groove_sends_edit(0,0,change);
    unsigned both=i?lfo_value(0,0):send_value(0,0);
    CHECK(first!=start && both!=first);
    CHECK(groove_edit_undo()==0);
    CHECK((i?lfo_value(0,0):send_value(0,0))==(elapsed_ms<=400?start:first));
    CHECK(groove_edit_undo()==0);
    CHECK((i?lfo_value(0,0):send_value(0,0))==both);
}
int main(void)
{
    for (unsigned t=0;t<sizeof delays/sizeof delays[0];t++) {
        for (unsigned rev=0;rev<2;rev++) {
            for (unsigned i=0;i<16;i++) sends_and_lfo(i,rev,&delays[t]);
            for (unsigned i=0;i<8;i++) clear_and_source(i,rev,&delays[t]);
        }
        repeated(0,&delays[t]);
        repeated(1,&delays[t]);
    }
    printf("Undo tag regression: %u cases; %u failed checks\n",cases,failures);
    return failures!=0;
}
