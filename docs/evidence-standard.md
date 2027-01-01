# Our Atrocities: Evidence Standard

Draft v0.1, December 2026. This is the rule book every event must meet before it is published.

## 1. What qualifies for the map

An event is included when **all three** are true:

1. **It happened, and the core facts are documented** by at least one Tier 1 or Tier 2 source (see section 2).
2. **A state, or an organized group, was responsible**, or it is a protest or restriction tied to such an action. Non-state perpetrators (armed groups, militias, religious or political movements, criminal groups such as illegal miners) qualify when Tier 1 or 2 sources document their responsibility (the editor, Dec 17 2026; this settles earlier questions about ISIS, the RSF and Haximu). Name the group as the responsible party, and note any state that armed, protected or failed to stop it.
   **Exception: documented corporate cover-ups.** A company or industry can be the responsible party when a court, government inquiry or the company's own released documents show that it knowingly hid serious harm to the public (for example the tobacco industry hiding the link between smoking and cancer). These appear in Covert & theories with the party named as the company or industry, never as a state.
   **Private contractors (the editor, Dec 23 2026).** Harm by a private contractor counts as a state's responsibility when that state hired the contractor and the harm happened while doing the job it was hired for. Name both: the company (and its staff) as one responsible party, and the state with the agency that hired and oversaw it as another. Example: Nisour Square (Blackwater guards on a State Department contract).
3. **It falls into one of the event types** in section 4.

Scale alone does not qualify an event. Size is recorded and filterable, not a gate.

## 2. Source tiers

| Tier | What it is | Examples | How it can be used |
|---|---|---|---|
| **1. Primary records** | Documents created by the events or by official investigations | Court records and verdicts, government archives (National Archives, declassified files), congressional and parliamentary inquiries, truth commission reports, UN commission findings, military investigation reports, laws and executive orders | Can establish any fact on its own |
| **2. Independent investigation and scholarship** | Careful work by people who examined the evidence | Peer-reviewed history, university press books, Human Rights Watch, Amnesty International, ICRC, USHMM, investigative journalism from major outlets with named reporters | Can establish facts; numbers need two sources that agree or a stated range |
| **3. Reference and context** | Summaries of the above | Britannica, museum and memorial sites, educational outlets such as History.com and the Zinn Education Project | Background only. Every fact they support must trace back to Tier 1 or 2 |
| **Not citable** | | Wikipedia, blogs, social media, partisan advocacy sites, AI output | Use to find sources, never cite them |

Rules:
- Every event needs **at least one Tier 1 source** before it is published. If none exists (for example, records were destroyed), say so in "What the records show."
- **Casualty numbers** are always a range with the source of each end. Never pick the most dramatic figure.
- **Every link gets an archived copy** (web.archive.org) saved on the day it was checked.
  The "Archive sources" GitHub Action (`scripts/archive_sources.py`) saves these copies and opens a pull request with the links. An entry may be published once every claim has been checked against an opened source; the archive link follows within a week.
- **Cite sentence by sentence.** In the written sections, put the source marker after each factual sentence, for example `[s2]`; the site turns it into a numbered link.

## 3. The six sections of every event

1. **What happened.** Plain chronology: who, what, where, when. No adjectives that the sources do not use.
2. **Who was affected.** Groups and numbers, as ranges. Named victims only where already public and named respectfully.
3. **What the records show.** The key documents and what they say, quoted where possible.
4. **What those responsible said.** Official statements at the time, later justifications, apologies, compensation, or denials. Quote directly and date each one.
5. **What is disputed.** Real disagreements among credible sources: numbers, intent, legal classification (for example "genocide" versus "massacre"), necessity. Present each side with its source. Do not invent balance where the record is settled.
6. **Check for yourself.** Every source, its tier, and its archived link.

## 4. Map categories (`type`, filter values)

The category picks the marker and the filter group. It is not a finding. What a record is about, what wrongdoing it documents and what a court decided are separate fields: see section 16.

| Type | Use when |
|---|---|
| Genocide | A court, commission, or scholarly consensus applies the term under the 1948 Convention definition. Otherwise put it in "What is disputed." |
| Massacre | Mass killing of non-combatants in a single event or short span |
| War or military campaign | A whole war or a campaign inside it. Being listed here implies no crime; the specific abuses are named in the classification and in their own records |
| War crime | A specific incident or group of crimes that broke the laws of war: targeting civilians, killing prisoners, banned weapons. Never a whole war, and never an event that ended before 1863, when the laws of war were first written down for an army |
| Torture and detention abuse | Torture, abuse of detainees, black sites |
| Forced removal and internment | Deportation, forced relocation, internment camps |
| Enslavement and forced labor | |
| Repression | State violence or legal restriction against a group: segregation laws, surveillance programs, violent suppression |
| Famine | Mass starvation that a state caused or made worse by its policies (seizing food, blocking relief or movement, false procurement quotas). Record what the records show about cause; drought or war alone does not qualify |
| Covert intervention | Coups, assassinations, or support for abusive forces, documented by declassified records |
| Conquest and occupation | Taking or ruling another people's territory by force or threat of force: invasion, annexation, military occupation. Record specific killings inside it as their own events and link them |
| Protest and resistance | Organized response to any of the above (linked to the event it responds to) |
| Covert program | A secret government program documented by declassified records, hearings or court findings (for example MKUltra, COINTELPRO). Never a disaster, a company's conduct or a crime by a private person |
| Cover-up or deception | A government or company hid or misstated something important (for example Watergate, the tobacco industry) |
| Industrial or health disaster | Mass harm from an industrial accident, pollution or a failed public service (for example Bhopal, Flint) |
| Criminal case | A crime by private persons, or a prosecution (for example the Lincoln assassination) |
| Claim or allegation under examination | Every unproven or disproven claim, and a record whose central allegation is not established |
| Human experimentation | Experiments on people without informed consent (for example the Tuskegee study) |

An event can have one primary type and up to two secondary types.

## 5. Evidence strength (filter value)

- **Established**: Tier 1 records plus agreeing Tier 2 work; core facts not seriously contested.
- **Well documented**: Strong Tier 2 evidence; some Tier 1 records; disputes about scale or intent only.
- **Contested**: Credible sources disagree on core facts. Shown, but labeled clearly.
- **Unproven theory**: A widely held claim the record does not settle either way. Shown only in the Covert programs and theories section, with what is and is not supported.
- **Disproven theory**: A claim that official investigations and independent experts directly refute. Shown only in that section, labeled as disproven, so readers can see what the evidence shows.

## 6. Writing and naming guide

- Neutral, specific language. "Soldiers shot 347 to 504 villagers" not "brutal slaughter."
- Quote the records instead of characterizing them.
- **Name an individual as responsible only when** a court, official inquiry, or their own documented statement says so. Otherwise name the institution.
- Use the names communities use for themselves.
- No images of identifiable victims unless published by the victims, their families, or an archive with context.
- Events with graphic detail carry a short content note above the text.

## 7. U.S. relationship

The site starts from what the United States has done, so every event (except theories) says how the U.S. relates to it, in one of four buckets, with a short "The U.S. role" paragraph (field `us_role`):

1. **Perpetrated by the U.S.** (or colonial powers on what is now U.S. soil)
2. **U.S.-backed or complicit**: coups, funding, arms, training, diplomatic cover
3. **U.S. witness, relief, response or recognition**
4. **Little or no U.S. role**: said plainly rather than forcing a U.S. angle

The paragraph follows the same rules as the rest of the entry: every claim needs a source.

## 8. Corrections

- Every event shows "Last checked" and a change log.
- Anyone can report an error. Reports are reviewed against this standard, and accepted corrections are logged publicly with the date and reason.
- Reports come in through `report.html`. When one is accepted, fix the record, add a line to its `changelog`, and add an entry to `data/corrections.json` with what the page said, what it says now, why, and a source. Never publish a reader's name or email.
- Corrections we find ourselves go on the same list.

## 9. Personal stories (data/people.json)

- Tell a person's story only when their name and story are already public: published by them, their family, a court or inquiry, an archive, or major outlets with named reporters.
- Every story links to its parent event, and every fact in it meets the same source tiers as events. Statements of fact the sources do not support are cut, not softened.
- Quote the person or their family in their own words, dated and sourced. Never invent dialogue or inner thoughts.
- Follow the family's stated wishes (the `family_wishes` field), such as how the person is named, what is left out, or not embedding audio.
- No portraits unless published by the family or an archive with context, as in section 6.
- Survivors' safety comes first: no portrait of a survivor who may still be living, or of a survivor of sexual violence within living memory. A portrait of someone who has died needs a stated free licence or public-domain basis, a copy in `assets/portraits/`, and a source that names the person.
- Cite the story sentence by sentence with `[sN]` markers, and give each person at least one of the `themes` listed in `assets/js/research-ui.js` (they drive the filters on Human Cost).
- Say when an account is the person's own ("she said", "by her account"), and give any official denial or dispute.
- A story resting on one source stays under review until a second, independent one is found.
- Never make or use a fictional portrait, a drawing or a generated image to fill a missing photograph. `portrait_note` says why there is none, but only for someone who has died: for a survivor who may be living the page simply shows no picture.
- A full profile adds `profile`: `background`, `family`, `work`, `acts` (resistance, advocacy, contributions) and `remembrance`, each a list of paragraphs with an `[sN]` marker in every one. Leave out a part the sources do not cover. The page says what is still unwritten.
- `documents` holds letters, photographs and papers: `kind`, `title`, `date`, `src`, `alt`, `text`, `credit`, `link`, `license`, `license_url`. Each needs the same licence basis as a portrait and shows nobody else who may be a living survivor (crop, and say so).
- `country` is only for a person whose event covers several countries: it says which one they lived in, for the filter.
- `data/people-groups.json` puts everyone in one or more of ten sections. The first is where their card appears. Every section stands for something the record says they did or lived through. The build stops if someone is in none.
- The wall of names (`people/names.html`, a view inside Human Cost; `wall` in the same file) names only people who have died and whose story is on the site. The line says who the person was, from their own story. The order is alphabetical, and there are no counts, votes, candles or visit numbers.
- Human Cost holds victims, survivors and people who spoke up (`"spoke_up": true` in `data/leaders.json`). Everyone else in that file appears on `power.html`, Power and Accountability.

## 10. Claims archive records (the editor, Dec 18 2026)

The Claims section is a research archive of conspiracy theories, historical allegations, disputed narratives and unexplained phenomena. Every Claims entry carries a `record` object plus the usual fields, so each record contains:

| Required part | Where it lives |
|---|---|
| Title | `title` |
| One-sentence description | `record.description` |
| Historical background | `record.background` |
| Origins of the theory | `record.origins` |
| Chronological development | `timeline` |
| Central allegations, each with its own label | `claims[]` with `label` |
| Documented facts | `record.documented_facts` |
| Evidence cited by proponents, and its reliability | `record.proponent_evidence[]` (`evidence`, `reliability`) |
| Contradictory evidence | `record.contradictory_evidence` |
| Alternative explanations | `record.alternative_explanations` |
| Unanswered questions | `record.unanswered_questions` |
| Current evidence assessment | `record.assessment` (and the entry's `evidence_strength`) |
| Related historical records | `related` |
| Credible primary and secondary sources | `sources` (tiers in section 2) |
| Authentic, appropriately licensed imagery where available | `data/media.json` |
| Date of last editorial review | `record.last_reviewed` |

**The seven questions (the editor, Dec 24 2026).** Every record is shown as the same seven questions, in this order (`inquiryHtml` in `assets/js/story.js`). `record.inquiry` holds the parts the older fields did not cover.

| Question | Fields |
|---|---|
| 1. What exactly is being claimed? | `inquiry.claim` (one sentence that starts with "That" and could be shown true or false), `claims[]` |
| 2. Where did the claim come from? | `origins`, `background`, `timeline` |
| 3. What evidence is offered in support? | `proponent_evidence` |
| 4. What evidence goes against it? | `contradictory_evidence`, `alternative_explanations` |
| 5. What has been independently verified? | `inquiry.independent` (`yes`, `partly` or `no`), `inquiry.verified`, `documented_facts` |
| 6. What is missing? | `inquiry.missing`, `unanswered_questions` |
| 7. What would change this assessment? | `inquiry.would_strengthen`, `inquiry.would_weaken` |

- `independent` is `yes` only when someone with no stake in the claim confirmed the main facts. A denial by the accused party, or a finding from its own office, is not an independent check. Use `partly` when some main facts rest on a party to the claim or on one source.
- Question 7 always names both directions, and names something that could really be found.
- **Same kind of allegation, same label.** Before labeling, look at how the archive rates the same kind of allegation about someone else. `contested` needs credible evidence for the allegation itself, not only for facts around it. If one is rated differently on purpose, its `assessment` says why (example: two allegations in `nine-eleven-inside-job`).
- **Peoples, religions and nationalities.** If a claim accuses one, or is often turned against one, add `record.group_note`. It is shown at the top. Never word an allegation so that its label could be read as support for the accusation.

Rules:
- **Five labels.** Each allegation in `claims[]` gets one `label`: `established` (strong, independently corroborated evidence), `well-documented` (substantial reliable documentation), `contested` (credible evidence exists, but significant interpretations remain disputed), `unproven` (insufficient reliable evidence) or `disproven` (reliable evidence contradicts the specific allegation). Assess allegations separately when a subject mixes documented facts with unsupported claims.
- The entry's own `evidence_strength` is the label of its **central allegation**. Claims entries are `unproven` or `disproven` at entry level; a subject whose central claim is established belongs in History or Covert instead.
- **Confirmed covert operations go in Covert**, not Claims (for example MKUltra, COINTELPRO, Northwoods). A Claims record may link to them under `related`.
- Popularity, secrecy, coincidence and the absence of evidence are never treated as proof. "Disproven" needs reliable evidence against the specific allegation, not just a lack of evidence for it.
- Never fabricate sources, quotations, evidence, images or details. Cite sentence by sentence with `[sN]`. A source read only in abstract says so in `link_status`, and only the abstract's claims are used.
- Where a theory targets a people or religion (for example antisemitic myths), say so plainly and keep the documented history of any real person or family separate from the myth.
- `scripts/check_claims_records.py` lists any Claims entry missing a required part. Run it before opening a pull request.

## 11. Sentence-level evidence (claim records)

Citing sentence by sentence (section 2) says which source backs a sentence. A claim record goes one step further and stores where in that source the support is, so a reader can select the sentence and see the passage itself.

**Where it lives.** One file per event at `data/evidence/<event id>.json`, kept beside `data/events.json` so the globe does not load every excerpt at start. The event gets `"claim_evidence": true`. Sources stay in the event's `sources` list; claim records point at them by id.

**Shape of a claim record.**

```json
{
  "id": "c4",
  "section": "who_was_affected",
  "text": "The exact sentence as it appears in that section, including its [s3] markers.",
  "verdict": "supported",
  "note": "Optional: limits, wording differences, or which part the source does not back.",
  "evidence": [
    {
      "source": "s3",
      "locator": "Paragraph 5",
      "excerpt": "The supporting words, copied exactly from the source.",
      "find": "A short run of words from the excerpt with no line breaks, used to link straight to the passage.",
      "shows": "In plain words, what this passage establishes."
    }
  ]
}
```

- A statement in "What those responsible said" uses `"section": "what_those_responsible_said"`, `"item"` (its position in that list, from 0) and the quote as `text`.
- **Verdicts.** `supported` (the passage states it), `partly-supported` (most of it is backed; the `note` says which part is not) or `not-found` (the cited source does not say it; fix the sentence or the source before publishing).
- **Locator.** A page number for a PDF or book, a paragraph number for a web page or transcript, or a section heading. Say how paragraphs are counted when it is not obvious.
- **Reliability.** Each source may carry a one-line `reliability` note in the event's `sources` list: what the source is reliable for and its limits. The panel shows it with the tier rule from section 2.
- **How statements are marked.** A small evidence seal follows each linked statement: filled when supported, half filled when partly supported, empty when not found.
- **Sharing.** A link ending `#event=<event id>&claim=<claim id>` opens the story with that statement's evidence showing; the panel's "Copy link to this evidence" button makes one.
- Never paraphrase in `excerpt`, and never add a source the event does not cite. If a sentence needs a source it does not cite, add the source and its marker to the event first, then the claim.
- Every sentence of a converted section must belong to a claim. `scripts/check_claim_evidence.py` checks this, checks that each claim's text matches the event word for word, and that the `[sN]` markers in a sentence match the sources its evidence cites. Run it before opening a pull request; editing a converted sentence means updating its claim in the same change.

**Rolling it out.** Convert published, Tier 1 sourced events first. For each event: open every cited source, copy the passage behind each sentence, write the claim records, run the checker and `python3 scripts/build_pages.py`, and log the change in the event's `changelog`.


## 12. Whistleblowers and insider evidence (Dec 22 2026)

Based on the Government Accountability Project's guides for journalists and public interest organizations (whistleblower.org/resources). Digest: project research file `whistleblower-guides-digest.md`.

**Weighing insider accounts**
- A whistleblower's own account is Tier 2 only when documents or a second independent witness back it up, or an official inquiry confirms it (then the inquiry is Tier 1). An uncorroborated insider account can only appear under "What is disputed", attributed by name or as "a former official said", never as fact.
- Separate what the person saw firsthand from what they heard. Say which it is ("did not witness it but heard from soldiers who were there").
- A disclosure that later led to charges, an inquiry or an official admission is recorded with that outcome and its source.

**Who exposed it (optional `exposed_by` field)**
- List the people who revealed the event: `name`, `role`, `what_they_did`, `what_happened_after` (each with `[sN]` markers). Shown as "Who exposed it" on the story panel and event page.
- For the Human Cost page each entry also has `id`, `kind` (insider, reporter, doctor, witness), `year`, `headline` (what they did, one line), `cost` (what happened to them, one line), `themes` (same keys as the stories) and an optional `quote` {`text`, `source`, `by`}. The short lines must say no more than the two cited fields do. A portrait, if one is free to use, goes in `data/portraits.json` under the `id`.
- Name a whistleblower only when they are already publicly identified by themselves, a court, an inquiry or major outlets with named reporters. Never identify an anonymous source, and never guess who one is.
- Record retaliation (firing, prosecution, threats, ostracism) and any later vindication only as the sources state it.

**Publishing leaked or insider material**
- Never post original leaked documents or photos of them. Printers leave tracking marks and metadata can identify the source. Link to where a court, Congress, an archive or a major outlet with named reporters already published them, and quote from that copy.
- Never solicit or publish classified material that has not already been officially released or widely published by major outlets.
- Our GitHub issue forms are public. They must tell readers not to post insider information there, and point them to the Government Accountability Project instead. We do not run a confidential tip line until we have a lawyer, secure channels (Signal or SecureDrop) and a written intake policy.

## 13. Accountability sections (the editor, Dec 22 2026)

Optional `accountability` object on an event. Each part appears only where the records support it; leave out any part that is thin. `scripts/check_accountability.py` checks citations and labels.

| Part | Heading on the page | Use it for |
|---|---|---|
| `warnings` | Warning signs ignored | Someone said so beforehand, on the record: `when`, `who`, `text`, and `then` (what came of it) |
| `failed` | How the system failed | Bodies that could have stopped it: `had` (what they knew or could do) and `did`. `title` can change the heading, as for Rwanda ("How the world failed to stop it") |
| `carried` | How it was carried out | Harm that was the plan. A government that did what it meant to do did not "fail". An event may have both parts when one body planned it and others let it happen |
| `said` | What they said, and what the records show | One statement beside the record that answers it. Both sides cited |
| `fates` | What happened to those responsible | `outcome` is one of the labels in `assets/js/accountability.js` |
| `after` | What changed afterward | `changed` (dated), `never` (what was not put right) and `today` (which protections exist now). No predictions |

Rules:
- The naming rule in section 6 applies. Someone acquitted is shown as acquitted, and is never described as guilty.
- "Never charged" and "no one was tried" need a source that says so. Silence in the records is not a source.
- Say "ignored" only when an inquiry found it, or when the record shows the reply.
- Later honors, promotions and pardons are recorded as plainly as punishments.

## 14. "The bad" or "Criticism and faults" on leaders' pages (the editor, Dec 22 2026)

Lines in `data/leaders.json` sit in `good`, `bad`, `faults` or `disputed`. One rule decides between `bad` and `faults` for every person, whatever their party, cause or reputation.

A line belongs in **The bad** when the person did, ordered, approved or knowingly backed one of these:
1. **Serious harm.** It cost people their lives, freedom, homes, land or basic rights. This includes enslaving people or helping slavery spread, starting or widening a war, occupations and coups, forced removal, segregation and other unequal treatment by law, and shutting people out because of race or origin.
2. **Abuse of power.** Public office was used to break the law, spy on or punish critics, take bribes, mislead the public into war, or hide wrongdoing. A court ruling or a formal censure for it counts.

Everything else that is critical goes in **Criticism and faults**: personal failings, policies that went badly, failed campaigns in a war already under way, offensive words, what critics or allies objected to, and lawful acts that were widely disputed.

How to apply it:
- **Judge the act the line records**, not the person. If the sources show something worse than the line says, rewrite the line from the source first, then sort it.
- **Acts done under their authority count** when the line names a specific act by their government. A general remark that an administration was corrupt does not.
- **Not acting** is The bad only when people were dying or losing their rights on a large scale and the person had the power to help. Economic policy that failed is a fault.
- **Words** are The bad when an official used them to cause or justify harm to people. Words that offended are a fault.
- **Activists are held to the same rule.** Campaigning to deny a group a basic right, or to have people deported, is The bad.
- **Pardons and impeachments** are treated alike for every president. A lawful pardon is a fault unless the record shows it hid the president's own wrongdoing. An impeachment that ended without a conviction is a charge, so it is a fault; the conduct behind it gets its own line, sorted on its own facts.
- **Something that merely happened to a person** is not a fault and is not listed.

Nothing is left out because it is mild. When a line moves, its references in `data/people-tags.json` move too (`b1` is the second line of The bad, `f0` the first of Criticism and faults).

## 15. "Verify this" (the editor, Dec 23 2026)

Every record page has a "Verify this" button. It lists each statement in the record beside the source given for it. `scripts/verify_panel.mjs` writes it from the data each time the pages are built, so there is nothing extra to fill in.

| Label | When it appears |
|---|---|
| Source's words shown | A passage was copied into `data/evidence/` (section 11), or the statement is a quotation from a source we read |
| Source read, no passage saved yet | At least one source cited for the statement has a `link_status` that says it was opened and read |
| Source cited, not fully read yet | A source is cited, but its `link_status` says it was not opened, only partly read, or is unclear |
| No source linked yet | The sentence has no `[sN]` marker and its item has no source |

Rules:
- Never write a passage or a date to fill a gap. The gap is what the reader should see.
- The date shown is the date in the source's `link_status`. It is when the source was read, not when that one sentence was checked. Only a claim record gives a date for a sentence.
- Start `link_status` with "opened and read" only when that is true. Any other opening words count as not fully read.
- To move a statement up, cite it with `[sN]`, read the source, then add a claim record with the passage.

## 16. Five separate classifications (Dec 24 2026)

A record answers five different questions, and an answer to one is never used as an answer to another.

| Question | Field | Rule |
|---|---|---|
| What is it about? (subject type) | `classification.subject` | War, disaster, policy, institution, investigation and so on. It implies no blame. |
| What wrongdoing is documented? | `classification.misconduct` | Specific acts, never a verdict on a whole war, country or group. Each has a `kind` and a `quote` in the record's own words. |
| How do historians describe it? | `classification.interpretation` | Whose view it is (`by`) and the words (`quote`), which may be the title of a listed source. |
| What did a court or other competent authority decide? | `classification.legal` | A `status`, the named court or body (`by`) and the `quote`. |
| Has our own review finished? | `status` | Draft, under review or published. |

```json
"classification": {
  "subject": "disaster",
  "misconduct": [ { "kind": "neglect", "quote": "Safety systems were not working" } ],
  "legal": [ { "status": "convicted", "by": "Court in Bhopal (2010)", "quote": "Found guilty in June 2010 of causing death by negligence" } ],
  "interpretation": [ { "by": "Who says it", "quote": "Words in the record" } ]
}
```

Leave out an empty list. The keys and their English and Spanish labels are in `assets/js/classification.js`, and nowhere else is a new one added. The Spanish label also goes in `assets/js/prefs.js`.

Rules:
- **The same standard applies whoever is responsible.** Choose the subject and name the acts in the same way for every government, group and company.
- **Misconduct belongs to the people who did it.** Never word a kind or a quote so that it blames a racial, religious or other identity group.
- **An allegation is not a finding.** Add `"alleged": true` when the record says an act is alleged or disputed. It is shown apart, as "Alleged, not established", and filters for documented misconduct leave it out.
- **No legal entry means only that none is recorded here.** The page says so, and says that this does not mean nobody was responsible. Charges, warrants and pending cases are never worded as findings.
- **"Genocide" as a category** needs a legal finding or a named interpretation.
- **Unproven and disproven claims** have only the subject `claim`. Their verdict and evidence sections say what is supported. A theory is neither false nor credible because of what it is about.
- **Acts of Humanity** have only a subject.
- Changing a category goes in the record's changelog.

`node scripts/check_classification.mjs` checks all of this for every record and runs on every pull request.

## 17. Serial murder cases (Dec 24 2026)

On the main page and on each case page, each candle is one person: proven in court, or else an official finding or estimate that is not in doubt. Brighter candles in the opening are people we can name (`court_place` says where, when the case covers several states). The wall lists every name in the data by surname.

The section is called **Stolen Lives** (page title "Stolen Lives: Serial Killers and the People They Killed"). Its parts are **Names Before Killers** (the lives), **Unheard** (what was said about people who were not taken seriously; the quotes are in `UNHEARD` in `scripts/build_killers.py` and must be in the case's own data) and **The Warnings Missed** (how each killer got away with it).

Cases live in `data/serial-killers.json`, not in `events.json`, because they are crimes by individuals and not by a state or an organized group. `scripts/build_killers.py` writes `serial-killers.html` and a page for each case.

- **The people who were killed come first**, on the page, in the cards and in the opening picture.
- **No ranking.** Cases are listed by date or by name. Never add a sort by number of victims, and never call anyone the "most prolific" in our own words.
- **Four counts, never added together:** `court` (killings a court found proven), `official` (named by an inquiry, police force or prosecutor), `claimed` (what the person said) and `estimate`. Each has its own source. Add `"doubted": true` when the count is seriously questioned. Write `"n": null` with a label when a conviction cannot be confirmed.
- **Kinds:** `medical` (killed people in their care), `street` (killed strangers or people met outside medical care), `other`.
- **No portraits of killers**, no graphic detail, and no names of survivors or of suspects who were never charged.
- **Names of the dead** need a source. Leave out the names of children when we do not know their families' wishes, and say so in `named_note`.
- **Lives** (`victims[].life`): one to three plain sentences about the person, each with a source. What they did, loved and were to others; never how they died. When reports disagree on an age or a number of children, leave it out. The page says whose lives we have no source for.
- **The Warnings Missed** (`how`): each entry has a `why` key from `whys` at the top of the data file and its own source. Report what an inquiry, court, reporter or relative said, and say who said it. `how_note` says that we found nothing. An empty mark on the main page means no source, not that it did not happen.
- **People who were acquitted are not named**, and neither is anyone police only suspected, unless the point is that they were wrongly blamed and a source says so. A case with nobody convicted has the outcome `unsolved` and a `known_as` of "".
- `notice` holds a warning some readers need first, such as the one for Aboriginal and Torres Strait Islander readers.
- **Share cards** show one light for each person, the counts and the outcome. No victim's name and no photo. After adding or changing a case, run `node scripts/build_og.js --killers`, then `python3 scripts/build_pages.py`.
- **Evidence Vault:** the "Stolen Lives" category (`index.html?category=killers`) lists the cases, with menus for the kind of case and the warnings missed. They are not counted among the records.
- **Search:** Theia finds a case by its name or a victim's name (`Theia.cases`). A country only finds cases when the question is about murder.
- `published` needs a Tier 1 source and nothing left to check. Otherwise the case is under review and `open` tells the reader what is missing. The build stops if this is broken.

## 18. Belief & Power (the editor, Dec 25 2026)

`belief.html` and the profiles in `belief/` are written by `scripts/build_belief.py` from `data/belief.json`. The rule is evidence above allegiance.

- **The same nine parts, in the same order, for every tradition**, religious or not: origins and development, scriptures and sacred texts, beliefs and practices, historical expansion, dark chapters, contributions to humanity, controversies and contradictions, modern-day influence, evidence and assessment. The build stops if a part is missing, if a citation has no source or if a source is never cited.
- **Worst chapters are told whoever is responsible.** Each has a `role`, our own reading of what religion did there: `motive`, `justification` (shown as "the excuse"), `both`, `context` or `institution`, with one line saying why. `against` names people of the same faith who objected. Leave it out when no source has been opened. Never fill it to look balanced.
- **A search for an event must not put one religion's name beside it.** A chapter about an event with its own full record gets `own_record: true`, which keeps it out of the site's search. The same failing gets the same chapter title in every tradition, so a search finds all of them.
- **Kinds of evidence.** Each moment on a profile's line of time says what it rests on (`evidence`): `archaeology`, `testimony` (shown as "Historical record"), `scholarship`, `teaching`, `symbolic`, `contested` or `unverified`. What a tradition teaches is never written as something that happened. A dark chapter counts as a historical record unless it says otherwise.
- **The line of time.** `chronology` holds everything that is not a dark chapter; each dark chapter has a `year`. The dots are true to scale. They are a selection, so never compare religions by counting them.  `belief/timeline.html` puts the lines of all profiles beside each other. Its cards never say that one thing led to another because both happened then, and each moment needs a region in `data/belief-timeline.json`.
- **The impact assessment** covers the same ten areas for every tradition, in the same order: freedom of belief, religious persecution, violence and coercion, political power, education, science, equality of women and men, care for others, culture, peace. Each line judges one institution, practice, place and period as `positive`, `negative`, `mixed` or `insufficient`, with a source. `drivers` say what lay behind it: religion, politics, money, ethnic hatred or nationalism, land. Where nothing has been researched, say `insufficient`; never fill an area to look balanced. No totals, averages or rankings, on the page or anywhere else.
- **Thirteen areas.** `areas` in the data is the plan of the whole division. An area is `planned`, `started` or `open`, and a planned area says so on the page.
- **Those who said no** (`refusers` in the data) are believers who stood against their own institutions, in order of time and never sorted or counted by religion. Each needs their own words, what they faced, did and paid, what changed, a source, and a link to a chapter of a profile. `wrong` says where a source shows they also did harm. Say so when we have not found what it cost. Without a portrait we are free to use, their words take its place.
- **No score for a religion.** Judge a named institution, movement, place and period. The assessment says what is missing.
- **Indigenous peoples are never grouped as one religion.** Each people gets a profile of its own.
- **Belief is not proof.** That people believed in witchcraft does not show that it worked. A supernatural claim that can be tested goes to Claims. Whether gods exist is not something this archive rules on.
- **Counts need their limits beside them.** Pew's harassment figures count countries with at least one case, not severity.
- A new profile starts as `review`. It becomes `published` when every sentence has been checked against its source.
- **Families** (`families`) are the tabs of `belief.html`, and the same tabs stand on every page inside the section. A tradition belongs to one family, in alphabetical order, and all look alike. `profile` links a full profile, `see` links something we already have about it, and without either the page says "Not written yet." Add no filler page. `kind` keeps religious traditions, magical practice, accusations and philosophical worldviews apart. Give `records` only when the record itself mentions the religion. A family or group `id` is a public address (`belief.html#dharmic`): never change one.
- **Thematic collections** (`collections` in `data/belief.json`, pages such as `belief/paganism.html`) are for subjects that are not one tradition. They have their own parts, made of `chapters`, `pairs` (an old religion beside the modern one, who told us about it, and what really connects them), `entries` and `tests`. The same rules on sources apply. Being accused of witchcraft, practicing magic and claiming a hidden power are three different things and are never counted together. Harmful rites are told as history, never as instructions. A claim that can be tested gets its own record in the Claims Observatory, and the page links to it. A chapter's `records` and `people` link to events and to stories in Human Cost.
- **People who call themselves witches** (`belief/witches.html`, Dec 28 2026) are a fourth thing, apart from the accused, the practitioners of the past and the tested claims. A path is listed with where and when a source first shows it, and a name that only sounds old says so. A label that no source defines (green, kitchen, sea) is reported as a label and not defined by us. Hoodoo, Vodou, Santería and brujería are described from sources close to each community, are never listed as kinds of witchcraft, and none of their rites is shown. The Sanctuary's tradition `witches` has the same id, so its research sheet is made from this page; its practices show no initiation and no rite of a coven. No practicing witch or member of those communities has read the page yet.
- A nonreligious worldview gets the same nine parts. Harm that its leaders or groups did or defended goes in part five with the role `context` or `institution`, because the other roles name religion. What atheist states did is told in part seven.
- After adding a profile: `python3 scripts/build_photos.py`, `python3 scripts/build_pages.py`, `node scripts/build_og.js --belief`, then `python3 scripts/build_pages.py` again. Test: `node scripts/test_belief.mjs`.

## 19. The Sanctuary (the editor, Dec 25 2026)

`sanctuary.html` is written by `scripts/build_sanctuary.py` from `data/sanctuary.json`. The room is drawn by `assets/js/sanctuary/` with the copy of three.js that the Atlas already uses.

- **Every thing on the altar has an entry in `learn`**: what people have done with it, with sources we opened, then `here`, which says what it is on this page. The build stops if a citation has no source or a `documented` entry has none. An object with no history to tell is called `ours`, and says so.
- **Symbols and religious objects** are listed under `which` with the tradition each comes from, in alphabetical order. Every symbol is gilded on the same disc. Each one has its own entry in `learn` (`symbol-…`, `artifact-…`). An object follows a real one in a museum, and `here` says which size we took and what we left out. No images of gods, no scripture as decoration, no invented writing, and no swastika in any form (its entry says why).
- **Things from different traditions may stand together**, and then the page names the traditions and says that the arrangement is the visitor's own.
- **Practices that belong to trained or initiated people are described, never imitated.** The bell is a plain hand bell for that reason.
- **Places are imagined and say so.** A place that rebuilds a real one is called `rebuilt`: the fifth item of its entry in `places` names its entry in `learn`, which has sources and says what is measured and what is a guess. `rooms.js` marks the measured numbers. Never act out what we do not know was done there, and if it is a grave, say so. Newgrange is the only one so far.
- **Guided practices** live in `data/sanctuary-practices.json` and all run on one engine (`practice.js`). A practice from a tradition needs a source for what it says and a `here` that states what we changed or left out. Quotes name their speaker. The build stops if a source is missing, a tradition lacks one of its six parts, or the list is not in alphabetical order.
- **Some traditions are only for reading.** When the ceremonies belong to initiated people, or a community has asked others not to copy them, the tradition has no practice and `closed` gives the reason, with sources. Set nothing out for it, and never offer it as something that a visitor's own practice draws on. Name a nation or a people (Lakota, Yoruba), never a continent as if it had one religion.
- **Kinds of practice**: `documented` (a text describes it), `contemporary` (people do it today and say so), `ours` (we wrote it, and it belongs to no tradition), `personal` (the visitor's, including any changed copy of ours). Never call something ancient because it feels old.
- **We show the least a practice needs.** Salat, the Eucharist, the Mourner's Kaddish the obligatory Bahá’í prayers, the Ardas and any rite of initiation are explained and never acted out. We do not count prayers for people, supply an image of a deity, or save which tradition someone looked at.
- **A practice never holds anyone.** Every step can be passed over, and pausing or ending is one press. The visitor's own altar is put aside first and comes back afterwards.
- **A visitor's own practice stays the visitor's own.** It can name a tradition it draws on, a source and a warning, but the page always calls it theirs and never a practice of that tradition.
- **One engine and one builder** (`practice.js`, `builder.js`, Dec 29 2026). Rituals, symbolic spells, prayers, meditations, remembrances, reflections with a card, seasonal days and ceremonies are the same kind of record (`sort`). Never add a second engine for one of them. A step can carry `do` (only what `deed()` in `state.js` knows), `time`, `paths` (ways to choose), `only` (the way it belongs to), `when` (a moment), `room` (light, hour, sound, view) and `block` (a group). Saved data with any of these says version 9; without them nothing changes. The three levels of the builder hide fields and never remove what is in them.
- **The builder's starts are ours and belong to no tradition.** The symbolic spell says plainly that it cannot act on events or on other people. A card is drawn by `deck.js`, once for each step, and cannot be drawn again to get a better one.
- **The place, the light, the sound and the altar come back** when a practice ends, and trying one out in the builder keeps nothing. A practice with sounds asks before it begins.
- **The Workbench** (`workbench.js`, `desk.js`, Dec 29 2026) is for reading, writing and preparing; the altar is where a practice is done. It stands in all nine places and is no place of its own. Since the Sanctuary Circle (Dec 30 2026, `circle.js`, `compass.js`, `docs/sanctuary-circle.md`) it is shared between two of the four stations around the visitor: the Grimoire (reading and writing) and the Ritual Studio (preparing). The compass may say where something waits; it never moves the visitor there by itself. It shows the library's own entries by their ids and holds no text about history itself. Every new way of working opens from its list first, and the thing on the desk that stands for it is a second way in. Never list something there that cannot be used yet. The great book on the desk shows a true diagram of the moon's phases and plain words, never invented magical writing.
- **The Apothecary and the tray** (`apothecary.js`, `data/sanctuary-apothecary.json`, Dec 30 2026). Every statement about a material says what it rests on: what records show, what people have believed, how it is used today, or what we do not know. The first and the third always have a source that was opened. A belief is told as a belief and never as an effect. No page says how to eat, burn or apply anything, and the cabinet says that real plants, resins and oils can be poisonous or catch fire. What belongs to a people (white sage) is told about and not offered for the altar. A picture that only stands for a plant says so. There are no amounts, nothing runs out and nothing is sold.
- **The drawing desk** (`easel.js`, `drawing.js`, Dec 29 2026) is a tool for a visitor's own pictures. It never says that a sign has power, offers no ready-made sign as if it were old, and names no tradition. Drawings stay in the visitor's browser (IndexedDB `oa-sanctuary-drawings`); no search reads them. A drawing in a practice is linked by its key, never copied.
- **My Grimoire** (`grimoire.js`, Dec 29 2026) holds what a visitor knows and makes; the journal holds what they lived and felt. It copies nothing: a page names a practice, a drawing, an altar, a reading, an entry of the library, a record or a document by its key or id (`REF` in `state.js`), and shows it as it is now. `assets/sanctuary/names.json` gives it the names of records and documents. Pages stay in the visitor's browser and Theia never reads them. A table of correspondences always has the column "Who says so", and we fill in none ourselves: what a color or a plant stands for differs between traditions.
- **The Learning Grimoire** (`lessons.js`, `data/grimoire/`, Dec 29 2026) teaches. Every lesson stands on one real piece of evidence, cites opened sources in both languages, says what we are not sure of, and never scores or locks anything. How to write one: `docs/grimoire-lessons.md`.
- **The Historical Library** (`books.js`, `data/books/`, Dec 29 2026) shows the old books themselves. Four things always stand apart, each under its own name: what is printed on the page, what a machine read, what it means in plain words, and our notes. We keep the mistakes of the printers and say that they are there. Every book's record says who wrote it, how sure that is, and what the book claims about itself without proof. A scan is never sharpened, recolored or completed; "More light" changes only what the reader sees. How to add a page or a book: `docs/historical-library.md`.
- **The encyclopedia** (`encyclopedia.js`, `data/encyclopedia/`, Dec 29 2026) marks every single statement: documented, scholars' reading, what its people say, disputed, or not known. It is labeled as historical study, and a practice that can be followed is always named apart from it. How to write an entry: `docs/encyclopedia.md`.
- **Intentions** are symbolic. Colors and objects are free choices and get no meaning from us. Do not add a love, luck, money, protection or healing intention, or one that is aimed at another person.
- **The moon** is shown only when asked for. `moon.js` works out where it stands and says nothing about meaning. What people make of it is in the entry `moon`, with sources, and is not called ancient.
- **No promises.** Nothing predicts, heals or controls another person, and nothing takes the place of medical care.
- **Private means private.** Everything a visitor makes stays in `localStorage` under `oa-sanctuary`. Saved data and imported files pass through `clean()` in `state.js`, and written words are only ever inserted as text. Theia never searches them. Before a visitor enters, the page shows our own altar, not theirs. Do not write that it is encrypted or synced.
- **Saving never erases what it did not change.** Several tabs can be open, and one may run older code. `store` in `state.js` writes only the parts that a tab changed and keeps parts it does not know. Give a new kind of data its own top-level key, and raise `V` only when older code must stop saving. A new type of thing on the altar is marked `more` in `TYPES`: `needs()` then marks only the data that holds one, so older tabs stop saving instead of throwing it away. A new part of a practice goes in `EXTRA` for the same reason.
- **No scores, streaks, counts of candles or reminders to return.** The only reminders are those a visitor writes in the calendar, and they show only here. Sound never starts by itself. Leaving is always one press.
- **Everything works without 3D.** A new control must also work in the Altar list, with a keyboard, and in Spanish (`spanish.js`).
- The stone, wood and bark are drawn by `scripts/make_sanctuary_textures.py`; shapes and sounds are made in code. If a place changes, take its picture (`assets/sanctuary/place-*.webp`) again, then run `node scripts/build_og.js --sanctuary`.
- **Cards** live in `data/sanctuary-tarot.json`. For every card three things stay apart: what is in the picture, a suggestion we wrote (`think`, `ask`), and what Waite's 1911 book said (`waite`, quoted as printed). What is in the picture belongs to a deck, never to the card: `decks.<deck>.art` describes each of that deck's own 78 pictures (`see`), with either what we mean by our own signs (`signs`) or what Waite wrote about Smith's picture (`said`, quoted as printed). Look at the picture itself when writing `see`, and name nothing that is not in it. `think` and `ask` serve every deck, so they never point at something only one deck shows. A new deck needs its own 78 descriptions, its credit and its `suits` before it can be chosen. A suggestion never says what will happen, and hard cards such as Death say plainly that they predict nothing.
- **The Tarot Studio** has three rooms under one bar: the reading table (`tarot.js`), the deck library and the card inspector (`studio.js`). Moving between them, or back to the Sanctuary, never changes a reading: one that was left carries `away` and waits under Cards and signs. The first controls of a room are in reach without scrolling past long texts. A deck with pictures lists its files in `decks.<deck>.files` with their widths, small ones for galleries and large ones for zooming, and the browser fetches the smallest that is sharp enough. A deck without `files` is drawn by `art.js`. Add a new deck to `DECKS` in `state.js` as well.
- **The card back looks the same both ways up**, so it never tells which card it is or how it lies. The test turns it around and compares. Keep that when you change `back()` in `art.js`.
- **Chance is honest.** Only `deck.js` shuffles, with the browser's secure random source, and nothing a visitor writes or does changes the order afterwards. Never weigh, filter or redraw cards, not even to spare someone a hard one.
- **Card pictures**: Pamela Colman Smith's 1909 designs, copied from Wikimedia Commons (`RWS_Tarot_*`, `Wands*`, `Cups*`, `Swords*`, `Pents*`), where they are marked public domain. Name her. The Gold line deck is drawn by `art.js`.
- **Cards and signs** other than the tarot live in `data/sanctuary-divination.json` and `data/sanctuary-iching.json`, are drawn by `signs.js` and shown by `oracles.js`. Each system has its own history, sources and `here`. Never explain one by another, and never say that they share a root unless a source does.
- **Each kind of chance is its own function in `deck.js`** (`mix`, `line`, `dots`), and `fair` tells the visitor in plain words how it works and how often each result comes. Coins and yarrow stalks give different odds, and the page says so.
- **What belongs to living, initiated or trained people is described and never cast**: Ifá, sikidy and the Maya day count are under `history` only. So is anything that needs an animal or a grave.
- **Quotes stay as printed**: James Legge (1882) for the I Ching, Bruce Dickins (1915) for the runes. The build checks each line of Legge against the figure it stands under. Our own question is always marked as ours. A rune has no blank stone and no upside-down meaning, because both are modern. A rune that hate groups use says so, with a source.
- **Pendulum, astrology and numerology explain and never answer.** The pendulum shows the physics of a hand that moves. The sky wheel shows where the sun stands and gives no horoscope. The word counter shows sums and gives no meaning. What someone types or picks there is not saved.
- **The Eternal Flame** (`flame.js`, `hall.js`) is a memorial, so it only holds the dead. Its names are the people and communities of the wall of names, one lamp each, all alike, in alphabetical order. A living person never appears there. `build_sanctuary.py` makes `assets/sanctuary/flame.json` from the records; do not edit that file.
- **A digital candle is called a drawing.** Never suggest that a real flame is lit, that anyone else sees it, or that others are present. Never show how many candles there are, here or anywhere else, and give nothing for lighting one.
- **Remembrance days** are in `data/sanctuary-flame.json`. Each needs a source that someone has opened, which says who keeps the day and when. Where a day is disputed or kept by one side of a conflict, the text says who keeps it.
- The hall is imagined and copies no real memorial. Real eternal flames are described only in "About this", with sources.
- **The journal** (`journal.js`) holds the visitor's own pages and shows the reflections, practices, readings and altars they kept, from where those are saved. It copies nothing. It never counts pages or days, suggests what to believe, or judges what is written. Its search stays inside it. Nothing from it may enter Theia, the site search, a link or a page address.
- **Private notes and public records stay apart.** A page of the kind "Historical research" is still the visitor's own. Never offer to publish it or mix it with the records.
- **Say plainly where things are kept**: this browser only, not locked, gone when browser data is cleared, and removed by Safari after seven days of use without a visit ([WebKit, Tracking Prevention](https://webkit.org/tracking-prevention/)). A new kind of saved thing must be in the copy file, in `store.merge()` and in the words that ask before erasing or replacing.
- **The calendar** (`calendar.js`) keeps astronomy apart from meaning. `moon.js` works out the moon, solstices and equinoxes, and they carry no meaning. The days of traditions are in `data/sanctuary-calendar.json`. Every day and every `how` needs a source that someone has opened, and the build checks it.
- **Days that move** have a `rule`, and `scripts/make_sacred_dates.py` fills in `dates`. Never type them by hand, never guess a year outside the table, and always say when a community may keep another day. Run the script again before 2035.
- **A tradition without a reliable date says so** (`none`) and shows no date. Do not list ceremonies that a community keeps to itself.
- **A remembrance, step by step** (`observe` in `flame.js`) has four parts that anyone can pass over: who it is for, silence, a candle, where to read on. Its silence shows only names that belong to that event. Nothing but a lit candle is saved, and nothing is asked of the visitor.
- **Related research in the hall** comes from the records: `related` in `events.json`, chapters of Belief & Power that name the record, and the country's history page. Never write a connection by hand. A record that a candle can be lit for links to the hall from its own page.
- **Research and practice** are two sides of one tradition. `build_sanctuary.py` makes `assets/sanctuary/research/<tradition>.json` from `belief.json`, or from the short account in `sanctuary-practices.json` when there is no full page, and then says what is missing. Do not edit those files, and set `page` on the tradition when its page exists. Research can be opened during a practice, and the clock waits meanwhile.
- **Labels** (`kinds` in `data/sanctuary.json`): documented practice, living tradition, reconstruction, symbolic simulation, our own design, your own creation, disputed interpretation, astronomy. What is acted out on the screen is also a symbolic simulation, and says so.
- **Theia finds the public texts** (`search_index()` in `build_sanctuary.py`, `Theia.sanctuary` in `theia.js`) and nothing a visitor made. A search for an event, a country or a people must not be answered with an altar: the name has to say every word asked, unless the question is about practice or remembrance.
- **Phones get less, never something else.** A small screen, a slow line or low quality fetches the `-half` pictures, which `make_sanctuary_textures.py` makes beside the full ones. Make both when a picture changes. On its own setting the picture gets simpler when a device cannot keep up, first with fewer dots and only then without candle shadows and dust, and finer again when it can; nothing is taken away from the altar, the texts or the practices.
- **The Sanctuary has a download budget.** The page with its own scripts and styles stays under 380 KB, and opening the 3D room adds at most 380 KB on a phone and 750 KB on a large screen (compressed, without fonts and the site's header). The test part `data` measures it. The first picture is asked for before anything else. A new deck, place or object must load only when someone chooses it.
- **Meditation** (`sit.js`) runs on the engine for practices. Every part can be left out: the breath, the chimes, the picture, the sounds, the questions and the clock. The guide never asks anyone to hold their breath or to go on, and one press ends it. It makes no claim about health, says that it is not care, and says that it can make some people feel worse. Do not add streaks, totals, levels or a voice that praises.
- **On a phone a panel is a sheet** (`sheet.js`, Dec 28 2026). It opens tall, so that at least 60% of an iPhone's screen is for reading, and can be drawn down to see the picture, or away to close it. A button beside Close does the same for a keyboard or a screen reader. Choosing a place or changing the light lowers it once, so that the change can be seen. After that the size is the visitor's own. Behind a tall sheet that changes nothing in the picture, the 3D room rests. Rows of choices may go on past the edge, and long panels have links to their parts. The test part `sheet` measures it.
- **What a device forces is not a choice.** When a phone drops the 3D picture, the page waits for it and then goes on without 3D for this visit only (`store.pass()`). Only what a visitor chooses is saved.
- **Mark the language.** The Sanctuary's own controls are translated. A text that exists only in English gets `lang: EN(text)`, so that a screen reader reads it as English on the Spanish page.
- **The long texts in Spanish** are in `data/sanctuary-es.json`, with the English as the key. Whoever changes a long text in English also changes its key and its Spanish there. Until then that text shows in English, and the build names it. The Spanish must cite the same sources, and the build stops if it does not. A quote is our own translation from the English and says so beside it. The books of Legge and Waite stay in English as printed. No native speaker or community has checked the Spanish yet.
- **How the room looks** (Dec 27 2026). Surfaces get their variety from code, not from more pictures: `vary()` in `scene.js` shades the stone and wood of a place by where it stands, `worn()` in `things.js` does the same for metal, wood, clay and stone on the altar. A copy of a place's material keeps this. Every piece gets a soft dark patch where it stands (`shade()`, sizes in `FOOT`); give a new piece its size there. One number, `flicker()`, moves both a candle's light and its flame, and it is noise, never added waves. What metal and water mirror is made from the place's own colors each time the place changes, and the one before is given back.
- **Four settings for the picture:** Automatic, Simple, Balanced, Full. Only Automatic changes by itself. Only Full has two lamps that throw shadows; do not give the others more.
- **The light of the day** (`hours.js`, Dec 28 2026). A visitor can give a place the light of dawn, day, dusk or night, or let it follow the clock of the device (`hour`). The usual setting is the place's own light. It changes colors only and gives no hour a meaning. The places whose light is real or is their subject keep it (`FIXED`): the open sky, Newgrange and the hall of the flame. The clock is read on the device and nothing is sent. With movement off the light changes at once.
- **The small card says where a thing comes from.** In Practice it shows one line of context, the first words of the thing's entry in `learn` and one main action. So begin every entry in `learn` with a sentence that is true and fair when it stands alone; when it is under 60 characters, the next one is shown too.
- **Views that move are a choice and stop at a touch.** The slow walk (`view('film')`) turns no faster than about two degrees a second, never runs while movement is off, and ends at the first drag, key or zoom. Seated at the altar may come closer than a place otherwise allows; a zoom ends it.
- **A thing on the altar does what it is.** The book opens the visitor's own journal. The beads count only when pressed, one at a time; the count lasts for the visit, is never saved, and the page suggests no words and no number of rounds.
- **The catalogue of things** (Dec 27 2026). `TYPES` in `state.js` says what a thing is and what can be changed about it (`finish`, `holds`, `lean`, `text`), `things` in `data/sanctuary.json` gives its name, its entry in `learn` and one line of cultural context in both languages, and `shelves` says where it is found. The build stops if one of these is missing or if a thing has no picture. Pictures are taken of our own models by `scripts/draw_sanctuary_things.mjs <name>`; take them again when a model changes. The newer models are in `pieces.js`, which a page fetches only when an altar needs one, so mark such a type `more`.
- **No thing without a use.** A new thing must do something that fits it: give light, sound, a way to an existing part of the Sanctuary, something true about the sky today, or a place to stand things on. The context line says where a thing comes from and never gives it to every tradition. Say what is living, what is closed and what is modern. Never offer an eagle feather, a bundle for smudging or a copy of an object that a community keeps to itself.
- **The broom, the mortar, the herb jar and the key** (Dec 28 2026) came with the page on witches today. The broom sweeps once and the pestle turns, each with a sound that the page makes; the key leads to the page on how a pendulum works; the jar and the mortar hold dried herbs, seeds, petals or salt. None of them cleans, protects, heals or answers anything, and each entry says so. Where we found no source that we could open for how witches use a thing today, its entry gives the history of the tool and says that the rest is missing. A jar is never called a spell jar, and nothing on the page is a recipe. They are the first things after version 6 of the saved data (`NEWEST` in `state.js`), so an altar that holds one says version 7.
- **Building and practicing are apart.** The altar opens in Practice, where a drag looks around and no key moves or removes anything. One thing can be moved there by hand: the one that the visitor tapped first, so that nothing is disturbed by accident, and the page offers Undo at once. Turning, adding and removing need Build. A guided practice always counts as Practice, and in it nothing can be moved at all. Everything that can be done with the hand in Build is also a button in the panel (`altar.js`), and works without 3D.
- **The guided first altar** (`welcome.js`, Dec 28 2026) asks one question, offers ready-made altars (`READY`) and has three short steps. It opens by itself only for someone who has nothing saved in this browser, and otherwise from the Altar panel. Every part can be passed over and one press ends it. The answer to the question is never saved. The ready-made altars are our own arrangements, say so, follow no tradition, and start with every flame unlit. An altar that someone has made goes to Saved altars before a ready-made one takes its place, and comes back when they stop or leave.
- **Without 3D the altar is drawn** (`sketch.js`, Dec 28 2026). It shows the visitor's own altar with cut-out pictures of the same models, one for each material and state, made by `node scripts/draw_sanctuary_things.mjs --cut`. Run that after adding or changing a thing; the test part `drawn` names what is missing. The drawing can be tapped and dragged, and the list beside it does the same for the keyboard and a screen reader. It does not show how a thing is turned or leans, the place, the weather or the light. Looking around, those three and the closer views are the only things that need 3D; say so, and add nothing else that does.
- **Back to one's own altar is one press.** The door says "Return to your altar" once something is saved here, and goes in the way the visitor went in last. "Go straight to my altar" (`direct`) skips the door, only for someone who chose it, and never when the address names a part of the page. The page outside still shows our altar and not theirs.
- **The visitor's own light** (`mood()` in `state.js`): the color of the light (`tint`), where it falls from (`from`) and how bright the candles are (`glow`). No color is given a meaning. Places in `FIXED` keep their light. A saved altar keeps the light it was saved in (`mood`).
- **Several sounds at once** (`mix`) are all made by the page. The birds copy no species, and nothing says that they do.
- **The session for today** (`today.js`) has a question of ours, someone to remember and a quiet moment. It opens only when it is pressed. Nothing says when someone was last here, how often they came or what they left out. Only a page that was written and a candle that was lit are saved. The questions come from no tradition, ask for no belief and never for a wish that something will happen.
- **People a visitor remembers** (`people`) are the visitor's own pages: a name, dates as far as they are known, a few words and a photograph made small on the device. They never appear on the wall of the Eternal Flame, in Theia or in the records. Their days show in the calendar and on entering, and can be turned off there.
- **What a beginner does not need waits behind one button.** In Build, the grid, several at once, the altar top and altar files are under More tools, and size, material, lean and copies are under one button on each thing. Put a new tool there unless a newcomer needs it.
- **Every change to the altar can be taken back** (`keep()` in `altar.js`), except flames and written words, which stay as they are. Clearing the altar asks first. Two things never stand inside each other: `touching()`, `settle()` and `carry()` in `state.js` decide it for every way of moving, and small things may stand on a tray, a step or a stand and go with it.
- **A photograph in the frame** is made small on the visitor's own device and kept with the altar in this browser. Nothing is sent. A file of one altar (`altarFile()`) carries no photograph and no written words, so that it can be given to someone else; the copy of everything (`store.export()`) has everything, and says so.
- **The sky objects** (`almanac.js`) work out where the sun and moon are and say nothing about meaning. They ask only for a latitude, never for a place, and keep neither.
- **Rune stones on the altar** show only Fehu, Uruz, Raido, Gebo, Isa and Laguz, so that no thing on the altar bears a rune that hate groups use.
- **Addresses that other pages link to:** `sanctuary.html#practice=<tradition or practice>`, `#flame`, `#flame=event:<id>` and `#flame=person:<id>`. Do not change them.
- Test: `node scripts/test_sanctuary.mjs`.
- **The library** (Dec 27 2026). Below the door the entries stand under seven tabs: Objects, Practices, Traditions, Divination, Sacred days, Environments, Sources (`TABS` in `build_sanctuary.py`, `library.js`). The page is still written whole, so it reads without scripts as one long list; `library.js` only shows one tab at a time and opens entries. An entry is written once and stands under one tab. Do not copy a text into a second entry: link to it.
- **An entry's address never changes.** `#about-<id>` opens the entry's tab and the entry, `#<id>-<n>` one of its sources, and `#objects`, `#practices`, `#traditions`, `#signs`, `#days`, `#environments`, `#sources`, `#labels` and `#review` the parts. Other pages and Theia link to these. If an entry must be renamed, keep the old id.
- **Filters choose, they do not search.** Each tab has a few filters that come from the data (the shelf of a thing, whether a tradition has a practice, whether a sign is cast by chance, only demonstrated, or only described). The only search is Theia, and the box in the library sends the question there. Do not add a second search.
- **Related entries come from the data** (`related()`): a symbol and its tradition, a tradition and its days and practice, a practice and what it sets out. The few pairs written by hand are in that function.
- **The list of sources is made, not written.** It holds every source that an entry cites, once, with the entries that cite it. The test compares it with the data.
- **Review is recorded, never assumed** (`review` in `data/sanctuary.json`). Four steps: written from sources, checked line by line, read by a specialist, read by the community. Every entry shows how far it has come, and the page counts from `review.done`. Add a line there only when that review has happened, with who did it as they agreed to be named, and the day. On Dec 27 2026 the list is empty: no person has checked an entry line by line, and no specialist or community has read one. The wording of the four steps and of what we promise reviewers is a draft by Claude until the editor confirms it.
- **What is only in English says so.** On the Spanish page an entry with a text that has no Spanish carries a note, and the review part says that the Spanish is our own and unreviewed.

## 20. The Virtual Museum (the editor, Dec 27 2026)

`museum.html` and `museum/<exhibition>.html` are written by `scripts/build_museum.py` from `data/museum/<exhibition>.json`. How the film works, and how to add one, is in [museum.md](museum.md). The rules for what an exhibition may say:

- **Three things stay apart:** what was found, what people did, and what they may have believed. A sentence about belief says "may", "perhaps" or "some researchers think", unless the people themselves wrote it down.
- **Every spoken line has a source** that someone has opened, or is marked `own` when it is our question or summary. The build stops without one or the other.
- **A claim that people argue about gets a card:** how strong the evidence is (strong, good with some doubt, contested, unknown), what supports it, and what limits it or speaks against it. The last part is never empty.
- **Every claim is one of four sorts,** and the film's Evidence Lens says which: established, interpretation, contested, or not supported. Established needs strong evidence. "Not supported" is for a claim that was widely repeated and failed when it was checked.
- **A reconstruction is built from published measurements,** says so on the screen, names its sources, and says in the credits and in the drawer beside the film what we guessed. The label on the picture begins with “Interpretation”. It is never used in place of a photograph of the real thing; the film shows both.
- **Light and sound are ours.** A moving lamp may darken a photograph but never adds to it. The sound under the voice is made by the browser and is never presented as ancient music.
- **Only finished exhibitions are listed.** The front page never announces one that cannot be opened.
- **A picture says what it is.** Original object, photograph of a place, replica, map, our drawing, our reconstruction or a later artwork: the label is on the screen while the picture is. A replica is never called an original. A painting made long after an event is an `artwork`: the picture's title gives its year and says the painter imagined it. A drawing of a grave shows a position, not a body, and says that it is not a measured plan.
- **The voice is synthetic and the page says so.** It never speaks as a person from the past.
- **Human remains** are shown only where the film needs them, with a line of warning, a way to skip and a way to hide the picture. The words tell the same story without it.
- **Pictures** need a license that lets this site use them, with the maker, the license and a link in the credits.
- **Living traditions are not evidence about the past.** People today are not shown as leftovers of an earlier age.
- **What a visitor does stays with the visitor.** Place, bookmarks and settings are in `localStorage` under `oa-museum`, and no search reads them.
- Test: `node scripts/test_museum.mjs`.

## 21. The Celestial Observatory (the editor, Dec 27 2026)

`observatory.html` is written by `scripts/build_observatory.py`. How the sky is worked out, and how right it is, is in [observatory.md](observatory.md). Its films follow section 20 as well. The rules:

- **Nothing in the sky is placed by hand or by chance.** Every star is in a catalogue, and every body stands where a published theory of its orbit puts it. What is only drawn (twilight, the corona, the glow of the air) is named as drawn.
- **The limits are on the page,** in numbers that `scripts/check_sky.mjs` holds the engine to. If the engine changes, both change together. An old date shows how unsure its clock is.
- **Four things stay apart:** what can be observed, what the records say, what people believed, and what scientists still only suppose. The words say which.
- **Astrology and signs from the sky are told as belief.** The page says that no test has shown that the stars shape our lives.
- **No belief is given to an ancient people without a source,** and no modern reading is passed off as theirs. A building's alignment is not proof of what its builders thought.
- **Constellation lines are one tradition's.** The page says that they are the Western ones. Other peoples' skies are added only from published work by, or agreed with, those peoples, and knowledge that a community keeps to itself stays out, even when it has been printed.
- **A calculated picture of the past says so on the screen,** and says when it shows more than people could see at the time.
- **A matching sky proves little.** Sky Through Time says of each old record what the sky settles and, just as large, what it cannot: not why people acted, not what God meant, not what a painter had in mind. "The sky agrees" is said only of what was computed. Words we shortened or summed up are called so beside them, and a record that fits a legend badly is shown as well as one that fits.
- **A people speaks for itself.** The Sacred Sky says who believed something, when, and from which source. For living peoples it uses only what they, or researchers working with them, have chosen to publish, and keeps out what they say is reserved. It says so where something is left out. A people that has shared nothing openly is left out, not guessed at.
- **Science does not correct a belief, and a belief does not correct science.** What a thing is stands first, by today's knowledge; what was said of it follows as theirs. Only a claim of fact is tested, such as a song said to be a map, or a date read from a holy book.
- **Science is not the hero of every story.** A film tells what an observation did not prove, who else held a careful view, and what power did on each side.
- **An instrument tells its limits and its price.** Every bench of Age of Discovery says what the measurement did not show, what we simplified, who paid for it and who was left out or harmed. No discovery is told as the work of one mind when the sources name others. A drawing explains a mechanism; it is never called a copy of an object.
- **A picture of space says what was measured and what was drawn.** Beyond Earth puts stars and galaxies only where a catalogue has them, and names what nobody has seen, such as our own galaxy from outside, a drawing. Every distance comes with the way it was found, and a number that measurers still disagree on is told as open.
- **A star is not a person.** The Celestial Sanctuary says when a star's light set out, with its give or take, and never that someone is in it, sends it or owns it. No year is named for a star whose distance is unsure by more than a tenth, and a year without a star is told as that. What visitors write there is private: it stays in their browser with the rest of the Sanctuary.
- **The Codex names the kind of knowledge in the margin.** Measured, written down, believed, found out, today's science and not yet known stand apart on every page of `codex/`, and every statement has its source beside it. A number that measurers disagree on is given as a range. A picture says when its colors were chosen or when it is no photograph. Written by `scripts/build_codex.py` from `data/observatory/codex.json`.
- **A place is the visitor's own business.** The browser is asked only when the visitor presses the button, the answer is rounded to about ten kilometers, and it stays in `localStorage` under `oa-observatory`.
- Tests: `node scripts/check_sky.mjs` and `node scripts/test_observatory.mjs`.

## 22. The Historical Knowledge Network (Dec 28 2026)

A subject page (`web/galileo.html`) is written by `scripts/build_network.py` from `data/network/`. How it works and how to add a subject is in [knowledge-network.md](knowledge-network.md). The rules:

- **One record, read in many places.** A subject page takes titles, claims, evidence labels, pictures and sources from the record they belong to. It never keeps its own version of them. What stands in `data/network/` is only what no other section says: the steps of a life, excerpts of documents, and a line on why each link matters.
- **A fact told in several places is held together.** The subject lists each place and the words it uses. When the words change, the build stops until someone has compared them. Two places may use different words where both are right; the page then says why.
- **An excerpt says who wrote it, when, and what it does not prove.** Words spoken under threat are named as that. An unsigned or disputed paper is named as that. The link goes to the full text.
- **Gaps are on the page.** What the site does not have about a subject stands under "Not here yet".
- **The links go both ways.** Each record a subject leans on links back to it. The builders ask `build_network.back()`, so no link is typed by hand.
- Test: `node scripts/test_network.mjs`.

## 23. A rating for each main claim (the editor, Dec 28 2026)

One `evidence_strength` describes a whole record. The main factual claims inside a record also get their own rating, because one claim can be weaker or stronger than the record around it (an established massacre with a contested death toll).

**The five ratings** are the same five keys everywhere: `established`, `well-documented`, `contested`, `unproven`, `disproven`. Their names and meanings, in English and Spanish, live in `data/evidence-ratings.json`, and any builder reads them from there. `CLAIM_LABELS` and `CLAIM_MEANS` in `assets/js/story.js` repeat them for the page; the checker stops if they differ.

| Rating | Meaning (the editor's words) | What the data must hold |
|---|---|---|
| Established | Supported by strong and converging evidence. | Passages from two different sources, one of them Tier 1. Nothing listed against. |
| Well documented | Credible documentation supports the finding. | At least one supporting passage. |
| Contested | Significant disagreement remains about the interpretation or facts. | At least one passage for and one against. |
| Unproven | Insufficient evidence to establish the claim. | `why` says what is missing. Passages are optional. |
| Disproven | Reliable evidence contradicts the claim. | At least one passage against. A lack of proof is unproven, not disproven. |

**Where it lives.** In the record's evidence file, `data/evidence/<event id>.json`, as the list `key_claims`, beside the sentence records of section 11. The event gets `"claim_ratings": true`. A file may hold `claims`, `key_claims` or both.

```json
{
  "id": "k2",
  "claim": "Between 347 and 504 people were killed.",
  "label": "contested",
  "why": "One or two plain sentences: why this rating, and what would be needed for a higher one.",
  "evidence": [ { "source": "s2", "locator": "Section, paragraph or page", "excerpt": "Copied word for word.", "find": "optional short run of words to link to", "shows": "What this passage establishes." } ],
  "against": [ { "source": "s8", "locator": "...", "excerpt": "...", "shows": "..." } ],
  "checked": "2026-12-28"
}
```

Rules:
- **Three to eight main claims a record.** Choose the assertions a reader would repeat: what was done, by whom, to how many, what was hidden, what a court or inquiry decided. Each is one sentence that could be shown true or false. It need not be a sentence of the record, but it must say no more than the record does.
- **A rating rests on passages that were opened.** Every passage comes from one of the record's own sources, that source is Tier 1 or 2, and its `link_status` starts with "opened and read". Open the source again on the day you rate; never rate from memory or from the record's own wording. Never paraphrase in `excerpt`.
- **Rate the evidence in hand.** If the source that would make a claim established has not been opened, the claim is well documented and `why` says so. A claim's rating may be lower than the record's `evidence_strength`; it should not be higher without changing the record too.
- **Sources that repeat each other count once.** Two articles that both summarize the same study are one source for this purpose; say so in `why`.
- **Contested needs credible evidence on both sides**, as in section 10. A denial by the party accused is not enough on its own.
- **A record that has not been rated says so** on its page. Never fill a rating to make a record look finished.
- **The same standard for everyone.** Same kind of claim, same kind of evidence, same rating, whoever is responsible.
- `checked` is the day the passages for that claim were read. `key_claims_method` in the file says how.
- A link ending `events/<event id>.html#rated-k2` opens that claim.
- Claims records (section 10) keep rating their allegations in `claims[]` with the same five keys. They do not use `key_claims`.

`scripts/check_claim_evidence.py` checks all of this and runs on every pull request. After changing a file, run it and `python3 scripts/build_pages.py`. If a record's source is removed or renumbered, the checker names the main claim that cites it.

**Rolling it out.** Published records with Tier 1 sources first, a few at a time, each batch its own pull request.

## 24. Who Runs the U.S. Government (Dec 31 2026)

`government.html` is written by `scripts/build_government.py` from `data/government.json`. It says who holds each office now, who answers to whom, and what each branch can do to stop another.

- **Every statement has English, Spanish and a source.** The build stops if one is missing, if a source is never cited, if there are not 15 departments and nine justices, or if the line of succession names someone else than the department does.
- **`as_of` is a promise.** It is the day every name was last checked against an opened source. Change it only after opening them again. Check after an election, a new Congress, a resignation or a confirmation.
- **An official page first, then the news.** Official pages can lag behind a change, and an encyclopedia can lag for weeks. Where a post changed in the last months, a dated report must agree.
- **Say "acting" when someone is acting,** and say when a post is empty. Someone who is nominated or expected is not yet in office.
- **Being listed is not an accusation.** A department links to a record only when that record names the department or a part of it as responsible.
- **Courts and disputes:** give the date and the vote, and what each side said where both were found. Say what a ruling left open. No predictions, and no praise or blame for a party.
- The change of Congress on January 3, 2027 has its own table (`change`). Once it has happened, move the new names into `tops`, `line` and `congress`, and take the table away.
- The CIA has a page of its own; this page names its director and links there.
- Test: `node scripts/test_government.mjs`.
