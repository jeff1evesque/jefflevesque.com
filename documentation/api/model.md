# Model

`GET https://api.jefflevesque.com/v1/public/model`

The site's models, and how each one scores. `/model` lists them, and `/model/<name>`
draws one model's track record and, for every model but a chip equipment model and a VIX
model, its nightly attempts. It serves scores to anyone, and to signed-in readers alone,
on a path of their own, an options model's nightly picks, a home-values model's
predictions for each ZIP code, an option-pairs model's nightly pairs, a weather model's
predictions for each state, and a refiner model's, a chip equipment model's and a VIX
model's nightly calls: see [Signed-in readers: the picks](#signed-in-readers-the-picks).
Nothing here says how a model is built.

Each model has a task, what it predicts. A stock model predicts the same three things
about each of the roughly 500 stocks in the S&P 500 for the next trading day, the three
that its loss scores: the chance its price goes up, the chance it beats the average
stock, and how far it moves. From format 5 it predicts them for three holds: from
9:40 AM to 3:40 PM on the next trading day, as before, and from 9:40 AM on the next
trading day to 3:40 PM 5 or 20 trading days later. One stock model, tables-gnn-prices,
predicts only how far each stock moves on the next trading day. An options model
predicts, for every S&P 500 option, the chance it makes money if bought at 9:40 AM on the
next trading day and sold at 3:40 PM 1, 5 or 20 trading days later, after the gap between
the buy and sell prices, and how much it makes. From format 7, the 5-minute model,
tables-minutes, predicts every 5 minutes of the trading day: the chance each stock goes
up, and the chance it beats the average stock, over the next 5, 15 and 30 minutes. From
format 12, a home-values model predicts, once a month, how each US ZIP code's home value
changes over the next 1, 3 and 12 months: the housing market's home value. It counts
months where the others count days. From format 13, an option-pairs model picks, each
night, 10 pairs of S&P 500 options, each a call and a put on the same stock, bought
together at 9:40 AM on the next trading day and sold at 3:40 PM 20 or 30 trading days
later: they make money when the stock moves far enough, up or down. From format 14, a
weather model predicts, each Monday night, how many flood alerts each of the 48
contiguous states will have in the Monday-to-Sunday week that starts the following
Monday, counting one for each event in each county or forecast zone. It counts weeks
where the others count days. From format 16, a refiner model calls, each night, whether
a pick goes up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20
trading days later: Valero's stock, and five refiners' stocks averaged. It says only up
or down, not how far, and it reads new flood alerts in the counties where oil
refineries are. From format 20, a chip equipment model says, each night, whether to buy
four makers of chip equipment at the 9:40 AM ask on the next trading day: Applied
Materials, KLA, Lam Research and Teradyne. Each call has two results: what the four made
when sold at the 3:40 PM bid 3 trading days later, and 5. From format 21 it has a third,
20 trading days later, and beside that one, what one call option on each of the four
made over the same days. From format 22, a VIX model says, after each trading day,
whether the VIX will close higher 5 and 20 trading days later than it closed that day.
Nothing is bought or sold. The api serves how those predictions score, and to a signed-in
reader, each night's picks of an options model, the options it ranks best, a home-values
model's newest predictions, an option-pairs model's newest pairs, a weather model's
newest predictions for each state, and a refiner model's, a chip equipment model's and a
VIX model's calls for their newest 60 nights.

Each night the trainer builds a new version of every model, then scores it and the
live version on the same held-out days. The new version goes live only if its loss is
no higher. From format 6, it goes live when its loss beats the baseline's instead, and
then trains again with the held-out days before it predicts. Each day a model
predicts is scored once that day's prices are in, an
options model's once each hold's sell day is, and from format 5 a stock model's 5 and
20-day holds once their last day is. A new version is still judged on its 1-day hold
alone, and the 5-minute model's on its 5-minute hold. tables-gnn-prices' new version is
built from scratch once a week instead, and isn't trained again. A home-values model's
new version is built from scratch once a month instead, and goes live when its 1-month
loss beats the better of two simple guesses. An option-pairs model's version is tested
on both its holds, each on its newest 20 nights whose results are in, and goes live when
it beats a coin flip on both. tables-pairs-trained and tables-pairs-lstm build a new
version once a week. tables-pairs, a formula, never gets one, so it is checked again
only after a take-down. A weather model's new version is made each Monday night instead,
and goes live when its loss on its held-out weeks beats its baseline, the better of two
simple guesses each week. A refiner model's new version is built from scratch on the
first night of each month instead, and goes live at once, with no test. Its loss on its
validation days is reported beside that of a copy of it trained without the floods, but
it doesn't have to beat anything to go live. A chip equipment model is a formula too:
nothing in it is learned from data. It never trains or gets a new version, and it has no
go-live check. A change to it would be a new model, with its own name. Two of the three
VIX models, trees-vix and mlp-vix, are built from scratch on the first night of each month
instead, and the new version always goes live, with no test. The third, formula-vix, is a
formula, and never trains.

A model that keeps doing worse than the baseline has its live version taken down, and
predicts nothing until a new version beats the baseline. A home-values model is never
taken down, and neither is a weather model, a refiner model, a chip equipment model or a
VIX model.

!!! note "Built after the pages that read it"

    The pages were built first, to this document. Until the API answers, `/model`
    says it has no models to show yet.

## Parameters

One path, four calls:

| Call | Parameters | `report` |
|---|---|---|
| The listing | none | JSON: every task, and every model with its latest scores |
| A model's summary | `Model=<name>&Report=summary` | JSON: one model's summary |
| A model's history | `Model=<name>&Report=history` | CSV: one row per nightly attempt, tables-gnn-prices' weekly one, a home-values model's monthly retrain, an option-pairs model's go-live check, a weather model's run each Monday night, a refiner model's monthly attempt, a chip equipment model's one version, or a VIX model's versions |
| A model's track record | `Model=<name>&Report=track-record` | CSV: one row per day it predicted, a home-values model's month, or a weather model's scored week |

| Parameter | Values | The application sends |
|---|---|---|
| `Model` | a model's `name`, from the listing | the model whose page is open, each model on `/model` for its trend line, and each one compared |
| `Report` | `summary`, `history`, `track-record` | `summary` for a weather model's row on `/model` and its page, from format 16 a refiner model's, from format 20 a chip equipment model's, and from format 22 a VIX model's; `history` for every model's page but a chip equipment model's and a VIX model's; `track-record` for a model's page, every other model's trend line, a comparison, and an options model's picks page |

`Model` and `Report` go together: either one alone is answered with a 400. This path
answers `Report=picks` with a 403: an options model's picks, and a home-values model's
predictions, are for signed-in readers, on the path below, and so are an option-pairs
model's pairs, a weather model's predictions for each state, and a refiner model's, a
chip equipment model's and a VIX model's calls.

## The scores

From format 3, each task in the listing names its models' scores, in the order `/model`
offers them. A task that names none has the four of the stock models. A stock model's:

| Score | What it measures |
|---|---|
| `loss` | three scores added up, below. Lower is better, and it decides whether an attempt goes live |
| `auc_up` | how well the predictions rank the stocks that went up above the ones that went down: 0.5 is a coin toss |
| `auc_beats` | the same, for the stocks that beat the average stock |
| `acc_up` | the share of stocks whose direction was called right, 0 to 1 |
| `top10_gain` | from format 3: the average gain of each night's top 10, the 10 stocks it is surest will go up, bought at the 9:40 AM ask and sold at the 3:40 PM bid the same day, as a share of what they cost |
| `top10_wins` | from format 3: how many of each night's top 10 made money, 0 to 10 |

From format 5, a stock model has each of these for each of three holds, scored on its
own, beside its own baseline:

| Hold | From 9:40 AM on the next trading day to | Its result comes in |
|---|---|---|
| 1-day | 3:40 PM the same day, as before | the next trading day |
| 5-day | 3:40 PM 5 trading days later | 6 trading days after the prediction |
| 20-day | 3:40 PM 20 trading days later | 21 trading days after the prediction |

The 5 and 20-day holds run over the same days as an options model's. A hold's
`top10_gain` and `top10_wins` are of its own top 10, bought at the 9:40 AM ask and sold
at the 3:40 PM bid on the hold's last day. **Combined** averages each day's three holds:
`loss`, its three parts, `auc_up`, `auc_beats` and `acc_up`. It comes in with the 20-day
result, about a month after the day, and the top 10 has none: a 20-day gain and a 1-day
gain aren't the same kind of number.

If every trading day is built, the 5-day hold switches on at the retrain on Saturday,
2026-10-31, and its first results come in on 2026-11-11. The 20-day hold switches on at
the retrain on Saturday, 2026-11-21, and its first results, with Combined's first, come
in on 2026-12-24. Until then their columns are empty, and their `holds` have no scores.

An options model's, from format 3:

| Score | What it measures |
|---|---|
| `loss` | for each hold that is on, the log loss of its chance and the pinball loss of its gain, added up. Lower is better, and it decides whether an attempt goes live |
| `profit_auc` | how well its chance ranks the options that made money above the ones that didn't: 0.5 is a coin flip |
| `top10_gain` | the average gain of each night's 10 best options for a hold, bought at the 9:40 AM ask and sold at the 3:40 PM bid on the sell day, as a share of what they cost |
| `top10_wins` | how many of them made money, 0 to 10 |

The listing still gives every model `auc_up`, `auc_beats` and `acc_up`, null for an
options model, which has none of them.

Beside each is the **know-nothing baseline**'s score on the same days: what a model
that knows nothing about any stock would score. For `top10_gain` and `top10_wins` it is
the average of everything the model could have picked: what a random pick got. Those
two are of what following each model's picks would have made, so `/model` compares
models of different tasks on them.

A home-values model's, from format 12, is `loss` alone: how far the predicted change in
each ZIP code's home value was from the real one, averaged over the ZIP codes, as a log
change. `0.0042` means off by about 0.42% of the home value. Lower is better. It has no
know-nothing baseline. It is scored against two simple guesses instead:

| Simple guess | Its loss | What it says |
|---|---|---|
| No change | `no_change_loss` | every ZIP code's home value stays the same |
| Last month's change, carried forward | `carried_loss` | each ZIP code keeps changing as it did over its newest month, and over 3 months, 3 times that |

Its baseline is the better guess, the one with the lower loss, as `baseline_loss`. It
predicts three holds, in months, each scored on its own beside both guesses:

| Hold | From a month's home values to | Its result comes in |
|---|---|---|
| `1m` | the next month's | once the next month's values count |
| `3m` | those 3 months later | once the third month's values count |
| `12m` | those 12 months later | once the twelfth month's values count |

Here `m` means months, unlike the 5-minute task's `5m`, `15m` and `30m`. A month's
values count from the 20th of the month after it: October 2026's from Nov 20, 2026. If
tables-housing's first version goes live, its first `1m` result, October 2026's, comes
in the run on Tue Dec 22, 2026, for Mon Dec 21, the first after November 2026's values
count on Dec 20. Its first `3m` result comes once January 2027 counts, from
Feb 20, 2027, and its first `12m` result once October 2027 counts, from Nov 20, 2027.
Home values: housing market.

An option-pairs model's, from format 13, are four, each beside its own baseline. Each
night it ranks the 100 pairs with the smallest gap between the buy and sell prices, and
picks its 10 best:

| Score | What it measures | Its baseline |
|---|---|---|
| `top10_right` | how many of the night's 10 best pairs did better than the middle one of its 100, 0 to 10 | 5, a coin flip |
| `top10_gain` | the average gain of those 10, after the gap between the buy and sell prices: `0.206` is 20.6% | what all 100 made |
| `top10_wins` | how many of the 10 made money | how many of any 10 did |
| `loss` | how far off its chances were that each pair does better than the middle one. Lower is better | 0.693, a coin flip |

Its task, `option-pairs`, names them `loss`, `top10_right`, `top10_gain` and
`top10_wins`, and `/model` offers `top10_right` first, and opens on it. This `loss` has
no parts. An option-pairs model predicts two holds, each scored on its own beside its
own baseline:

| Hold | From 9:40 AM on the next trading day to | Its result comes in |
|---|---|---|
| `20d` | 3:40 PM 20 trading days later | 21 trading days after the night |
| `30d` | 3:40 PM 30 trading days later | 31 trading days after the night |

Each pair is bought at the ask and sold at the bid. It has no 1 or 5-day hold, and no
Combined. It has `top10_gain` and `top10_wins` too, but `/model` compares an
option-pairs model only with the others of its task.

A weather model's, from format 14, is `loss` alone: how far its predicted counts were
from the real ones, over the 48 states. Lower is better. It has no know-nothing
baseline. It is scored against two simple guesses instead:

| Simple guess | Its loss | What it says |
|---|---|---|
| Usual for the time of year | `baseline_usual_loss` | each state has its average count for that week of the year |
| Last week's count, carried forward | `baseline_last_week_loss` | each state has its count in the newest finished week when the prediction was made |

Its baseline is the better guess each week, the one with the lower loss, as
`baseline_loss`. It predicts one hold, in weeks:

| Hold | From the Monday night it is made, it predicts | Its result comes in |
|---|---|---|
| `2w` | the Monday-to-Sunday week that starts the following Monday | the Monday night after that week ends, 2 weeks after the prediction |

Here `w` means weeks, and weeks are in UTC. Each Monday night, in the nightly run early
Tuesday, it learns from the alerts through the Sunday before, and predicts the week that
starts the following Monday. That week is scored once it is over, by the run the Monday
night after it ends. The run on Monday night, Dec 21, 2026 reads the alerts through
Sunday, Dec 20, and predicts Dec 28 to Jan 3. The run on Monday night, Jan 4, 2027 scores
that week.

From format 15, it is set beside NOAA's week-2 hazards outlook too, turned into a count
for each state and scored the same way. The model uses alerts up to Sunday and predicts
the Monday-to-Sunday week that starts 8 days later. NOAA's outlook here is the one it
issues the next day, Monday, for days 8 to 14 ahead: that week's Tuesday to the Monday
after. So NOAA has seen one more day of weather than the model. Format 15 adds
`noaa_loss` to a track record, `noaa` to a summary's `averages`, and `noaa` and
`noaa_risk` to the predictions for each state, each below.

A refiner model's, from format 16, is `acc_up` alone: up/down accuracy. Each night it
calls each of its picks up or down. Its `acc_up` is each night's share of its picks
called right, averaged over its latest 20 scored nights. Higher is better. Its baseline
is always calling up: the same average of each night's share of its picks that went up.
The picks:

| Pick | `id` | What it is |
|---|---|---|
| Valero | `VLO` | Valero's stock |
| Five refiners | `refiners5` | Exxon Mobil, Chevron, Valero, Marathon Petroleum and Phillips 66, their five moves averaged |

There are two refiner models. mlp-refinery-floods calls both picks, so each night's
share is of two. gnn-refinery-floods calls `VLO` alone. A refiner model predicts one
hold:

| Hold | From 9:40 AM on the next trading day to | Its result comes in |
|---|---|---|
| `20d` | 3:40 PM 20 trading days later | 21 trading days after the night |

Each pick is bought at the 9:40 AM ask and sold at the 3:40 PM bid. The model says only
which way it goes, up or down, not how far.

Each refiner model also trains a copy of itself with every flood number set to 0: its
no-floods copy. On a night the model gives a pick a higher chance of going up than its
copy does, the floods pushed its call toward up. The copy isn't a model of its own.

On the first night of each month, a refiner model is trained again from scratch, and
the new version goes live at once. Its loss on its validation days, which it never
trained on, is reported beside its no-floods copy's, but there's no test it has to pass
first.

A chip equipment model's, from format 20, are two. Each night it says whether to buy
four stocks, and when it says to buy them, that's a buy call. Each score is set beside
its own baseline, buying the four every night:

| Score | What it measures | Its baseline |
|---|---|---|
| `call_gain` | the four's average gain after a buy call, as a share: `0.0098` is +0.98%. Higher is better | their average gain after every night, with a buy call or without one |
| `call_wins` | the share of its buy calls that made money, the four averaged. Higher is better | the same share of every night, with a buy call or without one |

The four:

| Stock | `id` |
|---|---|
| Applied Materials | `AMAT` |
| KLA | `KLAC` |
| Lam Research | `LRCX` |
| Teradyne | `TER` |

There is one chip equipment model, formula-chip-equipment. Each call is scored on two
holds, and from format 21 on three, each beside its own baseline:

| Hold | From 9:40 AM on the next trading day to | Its result comes in |
|---|---|---|
| `3d` | 3:40 PM 3 trading days later | 4 trading days after the night |
| `5d` | 3:40 PM 5 trading days later | 6 trading days after the night |
| `20d`, from format 21 | 3:40 PM 20 trading days later | 21 trading days after the night |

Each of the four is bought at the ask and sold at the bid, and their four gains are
averaged. It's one call, so the buy calls are the same on every hold. The 3-day hold is
the main one: the listing's own scores are that hold's. A night with no buy call is
scored too, for the baseline.

From format 21, each night is also scored on the 20-day hold with one call option on
each of the four, in place of its shares. The stock is already above the option's strike,
and the option has about two months left. It's bought and sold at the same times as the
shares, and its gain is a share of what it cost: `-1` is all of it lost. This is a second
number beside the shares' 20-day result, not one of the model's scores, and the listing
doesn't give it. The summary, the track record and the calls do, each below.

Both scores take in every scored night since the model started, not just its latest 20,
as buy calls can be few and far between. Its first night is Mon, Dec 28, 2026. Its first
3-day result comes in on Mon, Jan 4, 2027, its first 5-day result on Wed, Jan 6, and its
first 20-day result, the call options' with it, on Thu, Jan 28. It has no `loss`, and
`/model` compares it only with others of its task.

A VIX model's, from format 22, is `acc_up` alone: up/down accuracy, the share of its calls
that were right. Higher is better. Its baseline is one simple guess, the same for all
three models, scored on the same nights. The three:

| Model | Its calls |
|---|---|
| trees-vix, mlp-vix | up or down every night, each with its chance that the VIX closes higher |
| formula-vix | up on some nights, about 29 a year on past years, and no call on the others. It never says down, and gives no chance |

Each call is on one of two holds, and each hold is scored on its own. Nothing is bought,
so a hold is counted from the night of the call:

| Hold | The call | Its result comes in |
|---|---|---|
| `5d` | whether the VIX closes higher 5 trading days later than it closed that day | 5 trading days after the night |
| `20d` | the same, 20 trading days later | 20 trading days after the night |

The score takes in every scored night since the model started, not just its latest 20. A
night the VIX closes exactly where it was doesn't count, nor does a night without a call.
The models' first night is Mon, Jan 4, 2027. Its 5-day result comes in on Mon, Jan 11, and
its 20-day result on Tue, Feb 2. They have no `loss`, and `/model` compares them only with
each other.

A stock model's `loss` is not a single log loss. It is three scores added up, each
lower-is-better:

| Part | What it measures |
|---|---|
| `up_log_loss` | the log loss of whether each stock went up |
| `beats_log_loss` | the log loss of whether it beat the average stock |
| `move_pinball` | the pinball loss of the size of its move |

A coin flip scores 0.693 on each of the first two, so a stock model that knows nothing
scores about 1.65. A history and a track record carry each part as they carry a score,
under the same prefixes: `attempt_up_log_loss`, `live_up_log_loss` and
`baseline_up_log_loss` in a history, and `up_log_loss` and `baseline_up_log_loss` in a
track record. The listing carries only `loss`.

tables-gnn-prices predicts only the last of the three, the size of the move. Its
`up_log_loss` and `beats_log_loss` are the baseline's, so it beats or misses the baseline
by the same amount on `loss` as on `move_pinball`. Its `auc_up`, `auc_beats` and `acc_up`
are the baseline's too, and its `top10_gain` and `top10_wins` are empty.

An options model's `loss` on a hold is two scores added up, each lower-is-better:

| Part | What it measures |
|---|---|
| `profit_log_loss` | the log loss of the chance each option makes money |
| `gain_pinball` | the pinball loss of its gain |

A track record carries them for each hold alone, as `profit_log_loss_1d`,
`gain_pinball_1d` and so on, and the baseline's as `baseline_profit_log_loss_1d` and so
on. Its plain columns have neither.

The 5-minute model, from format 7, has a stock model's scores. Its top 10 is the 10
stocks it is surest will go up at each 5-minute mark of the day, bought at the ask then
and sold at the bid when the hold ends. Its `loss` is two scores added up, not three:
`up_log_loss` and `beats_log_loss`. So a model that knows nothing scores about 1.39, and
its reports have no `move_pinball`. It predicts three holds, in minutes, each scored on
its own beside its own baseline, all three once the day's minutes are in:

| Hold | From each 5-minute mark to | Its marks, on a full trading day |
|---|---|---|
| `5m` | 5 minutes later | 9:35 AM to 3:55 PM |
| `15m` | 15 minutes later | 9:35 AM to 3:45 PM |
| `30m` | 30 minutes later | 9:35 AM to 3:30 PM |

Here `m` means minutes, unlike a home-values model's `1m`, `3m` and `12m`.

A history and a track record carry more scores than these. Nothing on the site reads
them, and none decides anything: going live and taking a version down go by `loss`. A
stock model's come under the same prefixes as its other scores, and in a track record
for each hold too, though not for Combined:

| Score | What it measures |
|---|---|
| `share_up` | the share of stocks that went up. It describes the days, so it is the same for the model and the baseline |
| `up_brier` | the Brier score of the chance each stock goes up: the average squared gap between the chance and what happened, 1 for up and 0 for down. Lower is better, and a 50% chance for every stock scores 0.25 |
| `up_precision` | of the stocks it gave a 50% or higher chance of going up, the share that did. 0 where it gave none |
| `up_recall` | of the stocks that went up, the share it gave a 50% or higher chance. 0 where none went up |
| `up_f1` | precision and recall in one number, their harmonic mean |
| `beats_brier`, `beats_precision`, `beats_recall`, `beats_f1` | the same, for whether each stock beat the average stock |
| `beats_accuracy` | the share of stocks whose beat-the-average call was right, 0 to 1 |
| `move_pinball_p10`, `move_pinball_p50`, `move_pinball_p90` | the pinball loss of each of its three guesses at the size of the move, the 10th, 50th and 90th percentile. `move_pinball` is their average |
| `move_inside_p10_p90` | the share of moves that landed between its 10th and 90th percentile guesses. A range as wide as it should be holds 8 in 10, 0.8 |
| `move_auc_bigger_than_expected` | how well its middle guess ranks the stocks that moved more than the options expected above the ones that didn't: 0.5 is a coin flip |
| `move_rank_correlation` | how closely the order of its middle guesses matches the order of the real moves, -1 to 1: 0 is no relation |

The baseline gives every stock the same chance, so it says yes to all of them or to
none. Its precision and recall are then the share that went up and 1, or 0 and 0.

An options model's come in a history under `attempt_`, `live_` and `baseline_` as its
plain scores do, and in a track record for each hold alone, as its loss's parts do:

| Score | What it measures |
|---|---|
| `share_profit` | the share of options that made money. It describes the days, so it is the same for the model and the baseline |
| `gain_inside_p10_p90` | the share of options whose gain landed between its 10th and 90th percentile guesses. A range as wide as it should be holds 8 in 10, 0.8 |

## Response: the listing

`report` is an object of `tasks` and `models`, and from 2026-10-15 on, `format_version`.
From format 4 it also has `average_days`: how many of a model's latest scored days its
`score` and `baseline` average, and how many it needs before it is no longer New. A
listing before format 4 has none, and both are 20. A home-values model averages its
latest 12 scored months instead, whatever `average_days` says, and is New until it has
12. From format 14, a weather model averages its latest 13 scored weeks instead, and is
New until it has 13: the 13 is its summary's `average_days`, not the listing's. From
format 20, a chip equipment model averages every scored night since it started instead,
so its summary's `average_days` is `null`. It is New until it has 20 nights with a 3-day
result. From format 22, a VIX model averages every scored night too, and is New until it
has 20 nights with a 5-day result, with a call or without one. The listing also has
`updated`, when it was written, in UTC with its offset, e.g. `2026-10-30T10:58:39+00:00`.

From format 13 it also has `types`, the types of model there are, each an `id` and a
`name`, in the order `/model`'s Model type filter lists them. Each model's `type` is one
of the `id`s. From format 16 it lists only the types in use, in this order, with the
new `mlp`, "MLP", last, and from format 22 `trees`, "Boosted trees", after it:

```json
"types": [{"id": "gnn", "name": "Graph neural network"},
          {"id": "rnn", "name": "Recurrent neural network"},
          {"id": "linear", "name": "Linear regression"},
          {"id": "formula", "name": "Formula"},
          {"id": "mlp", "name": "MLP"},
          {"id": "trees", "name": "Boosted trees"}]
```

From format 14 it also has `categories`, the categories of the models it lists, each an
`id` and a `name`, in the order `/model`'s Category filter lists them. Each model's
`category` is one of the `id`s:

```json
"categories": [{"id": "finance", "name": "Finance"},
               {"id": "weather", "name": "Weather"}]
```

A **task** is what a model predicts, and `/model` draws one list per task, in the
listing's order: `id`, the name a model gives it; `name`; `description`, one line on
what is predicted and when it is scored; and from format 3, `scores`, the names of its
models' scores, in the order `/model` offers them. The listing sorts tasks by `id`, so
from format 12 Home values, `home-values`, comes first, or from format 20 second, after
Chip equipment moves, below. `/model` lists Home values after the tasks that count days.
From format 13, Option pairs, `option-pairs`, comes between Stock moves,
`next-day-move`, and Option picks, `option-picks`, and `/model` lists it there too. From
format 14, Weather alerts, `weather-alerts`, comes last, and `/model` lists it last too,
after Home values. From format 16, Refiner moves, `refiner-moves`, comes between Option
picks, `option-picks`, and the weather task, `weather-alerts`, and `/model` lists it
after Option picks, before Home values. Its one score is `acc_up`:

```json
{"id": "refiner-moves", "name": "Refiner moves",
 "description": "Whether Valero’s stock, and five refiners’ stocks averaged, go up from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days later. Predicted every night from flood alerts where refineries are, and scored once the sell day’s prices are in.",
 "scores": ["acc_up"]}
```

Also from format 16, the weather task's `name` is "Alert counts". `/model` shows each
task's `name` as the listing gives it.

From format 20, Chip equipment moves, `chip-moves`, comes first, and `/model` lists it
after Refiner moves, before Home values. Its scores are `call_gain` and `call_wins`. From
format 21 its `description` names all three holds, where format 20's says "3 or 5 trading
days later":

```json
{"id": "chip-moves", "name": "Chip equipment moves",
 "description": "When to buy four makers of chip equipment, Applied Materials, KLA, Lam Research and Teradyne: at the 9:40 AM ask on the next trading day, to sell at the 3:40 PM bid 3, 5 or 20 trading days later. Called every night, and scored on each hold once its sell day’s prices are in.",
 "scores": ["call_gain", "call_wins"]}
```

From format 22, VIX moves, `vix-moves`, comes between Refiner moves, `refiner-moves`, and
the weather task, `weather-alerts`, and `/model` lists it after Chip equipment moves,
before Home values. Its one score is `acc_up`:

```json
{"id": "vix-moves", "name": "VIX moves",
 "description": "Whether the VIX will close higher 5 and 20 trading days later than it closed that day. Called after each trading day, and scored on the night each hold ends.",
 "scores": ["acc_up"]}
```

A **model** has:

| Field | |
|---|---|
| `name` | what `Model` takes, and the last part of its address on the site, `/model/<name>` |
| `task` | the `id` of the task it predicts |
| `type` | from format 13, what type of model it is: one of the `id`s in `types`, `gnn`, `rnn`, `linear` or `formula`, from format 16 `mlp`, or from format 22 `trees` |
| `category` | from format 14, which category it is in: one of the `id`s in `categories`, `finance` or `weather`. A weather model's is `weather`, and every other one's `finance` |
| `description` | one line about it |
| `started` | the first day it predicted, as `YYYY-MM-DD` |
| `retired` | the day it stopped being trained, or `null` while it still is |
| `scored_days` | the rows of its track record. Under `average_days`, the model is New |
| `live` | the version making its predictions: `since`, the day it was built from, not the night it went live, and `kind`, `first` while its first version is still live, or `nightly` or `weekly` for the update or retrain that made it, or from format 12 `monthly`, a home-values model's monthly retrain, as from format 16 a refiner model's monthly version is, and from format 22 a VIX model's. For a retired model, or one whose live version was taken down, the last version that predicted. From format 19, `went_live_on`, the date it went live, Eastern time: the morning after `since` on most nights, or days later when the run was late. The versions built from 2026-12-24 went live on 2026-12-27. `null` where it isn't known. From format 4, `days`, what it learned from, or `null` where the trainer has no record of it: `training`, how many days it trained on, `stopping`, how many decided when it stopped, and `first` and `last`, the oldest and newest of all those days. From format 6, a version that trained again with its held-out days counts every day it trained on, held-out days included, and its `stopping` is 0. Also from format 6, `fine_tune`, the trainer's check of that second run, on the 3 days its first run stopped on, which the second run never trained on: `passed`, whether it passed; `by`, the first run's loss on those days less the second run's, above 0 where the second run did better; and `slack`, how much worse it may do and still pass. A second run that fails leaves the first run live. `null` where there was no check, as for a version from before format 6. From format 10, `held_out`, how the version did on the held-out days its go-live was decided on, which it never trained on: `days`, those days; `loss`, its loss on them, as it was tested, before any second run; `replaced_loss`, the loss of the version it replaced on the same days, `null` for a first version; and `baseline_loss`, the know-nothing baseline's. `null` for a version with no row in its history. From format 11, `held_out` also has `reason`, why it went live, as its row of the history says: `ahead_of_baseline`, or for a version that went live before format 11, `ahead_of_live` or `first`. From format 16, a refiner model's is `monthly_refit`, below. From format 22, a VIX model's `held_out` is `null` |
| `attempts` | the rows of its history: `total`, and `went_live`, those that replaced the live version |
| `score` | each score averaged over the last `average_days` rows of its track record, or all of them while it has fewer; `null` while it has none. `loss`, `auc_up`, `auc_beats` and `acc_up` are always there, `null` where its task has none of them, and from format 3 `profit_auc`, `top10_gain` and `top10_wins` where it has them, and from format 13 `top10_right`. An options model's are its 1-day hold's, and from format 5 a stock model's too. An option-pairs model's are its 20-day hold's. From format 20, a chip equipment model has `call_gain` and `call_wins`, its 3-day hold's, over every scored night since it started, below. From format 22, a VIX model has `acc_up` alone, its 5-day hold's, over every scored night too |
| `baseline` | the baseline's scores averaged over the same days. A chip equipment model's take in every scored night, with a buy call or without one. A VIX model's take in the same nights as its own score |
| `holds` | from format 5, the model's scores on each hold: `1d`, `5d` and `20d`, and for a stock model `combined`. Each has `days`, how many scored days it has, and `score` and `baseline`: its task's scores averaged over its own latest `average_days` scored days, or all of them while it has fewer, and `null` before its first. `combined` has no top 10 scores. The model's own `score` and `baseline` are its `1d`'s. tables-gnn-prices has a stock model's four, but predicts the 1-day hold alone, so only its `1d` ever has scores. The 5-minute model's are `5m`, `15m` and `30m` instead, and its own `score` and `baseline` its `5m`'s. From format 12, a home-values model's are `1m`, `3m` and `12m` instead, below, and from format 13 an option-pairs model's `20d` and `30d`, below too. From format 14, a weather model's is `2w` alone, below, and from format 16 a refiner model's is `20d` alone, below too. From format 20, a chip equipment model's are `3d` and `5d`, and from format 21 `20d` too, over every scored night, below as well. From format 22, a VIX model's are `5d` and `20d`, over every scored night, below too |
| `down` | `null` while its live version is live. Otherwise `since`, the night it was taken down, and the check that did it: `days`, 1 for each scored day on its own or 5 or 20 for an average over its latest scored days, and `in_a_row`, how many scored days in a row it was worse. From format 3, `hold`: for an options model, the hold the check ran on, in trading days, and from format 5 for a stock model too, and from format 13 for an option-pairs model, 20 or 30. From format 4, `reason`: `worse`, a check as above; `not_ahead`, its live version went live without beating the baseline; or `track_record`, its track record showed nothing better than the baseline. For the last two, no check did it, and `days` and `in_a_row` are `null`. From format 5, a take-down for `worse` or `track_record` names its `hold`, and one for `not_ahead` none, since an attempt is judged on the 1-day hold |
| `behind` | one entry per check, as of the newest scored day: `days`; `in_a_row`, how many scored days in a row it has been worse, or `null` until it has enough days; and `limit`, the count that takes the live version down. From format 3, `hold`, as in `down`: an options model has every check for each hold, and from format 5 a stock model too, and from format 13 an option-pairs model, on its 20 and 30-day holds |
| `rates` | from format 12, a rates model's: the three rates its newest predictions read, below. Left out until the model's live version reads the rates |

The checks today: each day 5 days in a row, the 5-day average 10 days in a row, and the
20-day average 5 days in a row. A version goes live again only if it beats the baseline
on the days it was tested on. `down` and `behind` are there from `format_version` 2. A
`hold` of `null`, or none at all, is a check of a model with no holds, or of the 5-minute
model, which is checked on its 5-minute hold alone.

From format 12, a **rates model** is tables-gnn or tables-options plus three rates: the
30 and 15-year mortgage rates and the prime rate. tables-gnn-rates is a stock model, and
tables-options-rates an options model. Its `rates` has `day`, the day whose 3:40 PM
prices its newest predictions used, and `rates`, one entry per rate:

| Field | |
|---|---|
| `series` | which rate: `apor_30y` or `apor_15y`, the 30 or 15-year mortgage rate, or `prime`, the prime rate. An APOR is the CFPB's weekly average of the rates lenders offer |
| `level` | the rate, in percent: `6.08` is 6.08% |
| `change_1w`, `change_4w` | how much it changed over 1 week and over 4 weeks, in percentage points |
| `date` | for a mortgage rate, the first day of the week it covers. For the prime rate, two business days before `day`: a day's prime rate is posted at 4:15 PM the next business day, after that day's 3:40 PM prices |

```json
"rates": {"day": "2026-12-04", "rates": [
    {"series": "apor_30y", "level": 6.08, "change_1w": -0.04, "change_4w": -0.13, "date": "2026-11-30"},
    {"series": "apor_15y", "level": 5.41, "change_1w": -0.03, "change_4w": -0.11, "date": "2026-11-30"},
    {"series": "prime", "level": 6.75, "change_1w": 0, "change_4w": -0.25, "date": "2026-12-02"}]}
```

Mortgage rates: the CFPB. Prime rate: the Federal Reserve.

From format 12, a **home-values model**'s entry counts months:

- `scored_days` counts its scored months: those whose 1-month hold is scored.
- `score` and `baseline` are its `1m` hold's: `loss` alone, the other three `null`,
  averaged over its latest 12 scored months. `baseline` is the better simple guess's
  loss.
- `live.kind` is `first`, then `monthly`. `live.days` counts months, each as its first
  day, `YYYY-MM-01`: the version made from October 2026's values has `last`
  `2026-06-01`, the last month it used to decide when to stop. Its `held_out.days` are
  its 3 test months, `["2026-07-01", "2026-08-01", "2026-09-01"]`, and its
  `baseline_loss` is the better simple guess's.
- `live.fine_tune` and `down` are always `null`, and `behind` is always empty: it is
  never fine-tuned or taken down.
- `holds` are `1m`, `3m` and `12m`, each with `loss` alone, averaged over the hold's own
  latest 12 scored months. A hold is `{"days": 0, "score": null, "baseline": null}`
  until it is scored.

From format 13, there are three **option-pairs models**, which differ only in how they
judge a stock's usual move: tables-pairs uses a formula, its `type` `formula`;
tables-pairs-trained adds a linear regression, `linear`; and tables-pairs-lstm a
recurrent neural network, `rnn`. Each one's entry:

- `score` and `baseline` are its `20d` hold's, and both are `null` before its first
  result.
- `holds` are `20d` and `30d`, each `{"days": 0, "score": null, "baseline": null}` until
  its first result: 21 trading days after the night the model went live, its `started`,
  for the 20-day hold, and 31 for the 30-day hold. A model that started on Dec 14, 2026
  has its first 20-day result on Jan 14, 2027, and its first 30-day result on Jan 29. A
  weekly retrain that takes over later moves `live.since`, but the first version's
  nights are still the first scored.
- `live.days` is always `null` for tables-pairs: a formula learns from nothing.
- `attempts` counts its go-live checks, and those that went live. tables-pairs is
  checked again only after a take-down, and the other two once a week.
- `behind` has every check for each hold, with `hold` 20 or 30. It goes live when it
  beats a coin flip on both holds, and is taken down when it stays behind on either.

Of the models from before format 13, tables-gnn-prices' `type` is `linear`, and every
other one's `gnn`.

From format 14, a **weather model**'s entry counts weeks: in it, as in its summary, each
field named `days` counts weeks, and each week is its Monday, `YYYY-MM-DD`. There is one,
linear-flood-alerts, a linear regression, its `type` `linear` and its `category`
`weather`:

- `scored_days` counts its scored weeks.
- `started` is a fixed date from the trainer's settings, `2026-12-17`, not its first
  prediction. Its first run, early Saturday, Dec 19, 2026, UTC, builds the night of Friday,
  Dec 18: its history's first `day` and its first version's `live.since` are `2026-12-18`.
- `score` and `baseline` are its `2w` hold's: `loss` alone, the other three `null`,
  averaged over its latest 13 scored weeks, whatever `average_days` says, or all of them
  while it has fewer. `baseline` is the better simple guess's loss each week, the lower
  of the two.
- `live.kind` is `first`, then `weekly`. `live.days` counts weeks, and its `first` and
  `last` are each a week's Monday. `live.held_out.days` are the weeks the version was
  tested on, each its Monday.
- `holds` has its one hold, `2w`, whose `days` counts its scored weeks.
- `down` is always `null`, and `behind` is always empty: it is never taken down.

```json
{"name": "linear-flood-alerts", "task": "weather-alerts", "type": "linear", "category": "weather",
 "description": "Linear regression on each state’s last 4 weeks of flood alerts and the time of year",
 "started": "2026-11-09", "retired": null, "scored_days": 4,
 "live": {"since": "2026-11-09", "kind": "first",
          "days": {"training": 550, "stopping": 13, "first": "2016-01-04", "last": "2026-10-12"},
          "fine_tune": null,
          "held_out": {"days": ["2026-10-19", "2026-10-26", "2026-11-02"], "loss": 0.947,
                       "replaced_loss": null, "baseline_loss": 1.038, "reason": "ahead_of_baseline"}},
 "attempts": {"total": 6, "went_live": 1},
 "score": {"loss": 0.912, "auc_up": null, "auc_beats": null, "acc_up": null},
 "baseline": {"loss": 1.016, "auc_up": null, "auc_beats": null, "acc_up": null},
 "holds": {"2w": {"days": 4,
                  "score": {"loss": 0.912, "auc_up": null, "auc_beats": null, "acc_up": null},
                  "baseline": {"loss": 1.016, "auc_up": null, "auc_beats": null, "acc_up": null}}},
 "down": null, "behind": []}
```

Its 4 scored weeks, Nov 16 to Dec 13, 2026, average 0.912, beside the baseline's 1.016.
Its first version, made on Monday night, Nov 9, is still the live one.

From format 16, a **refiner model**'s entry has only the fields every model's has. There
are two, each in the category `finance`: mlp-refinery-floods, an MLP, its `type` `mlp`,
and gnn-refinery-floods, a graph neural network, `gnn`. What's particular to them:

- `scored_days` counts the nights that have a result in.
- `score` and `baseline` are its `20d` hold's: `acc_up` alone, the other three `null`,
  averaged over its latest 20 scored nights. The model's is each night's share of its
  picks called right, and the baseline's the same for always calling up.
- `live.kind` is `first` for its first version, then `monthly`. `live.version` names the
  live version, as its history's `attempt` does. `live.days` is `training`, `stopping`,
  `first` and `last`, as other models have it, and `live.fine_tune` is `null`.
- `live.held_out` is the live version's validation days, its stopping days, which it
  never trained on: `days`, those days; `loss`, its loss on them; `baseline_loss`, its
  no-floods copy's loss on them; `replaced_loss`, `null`; and `reason`, `monthly_refit`.
- `attempts.total` always equals `attempts.went_live`: each monthly version goes live.
- `holds` has its one hold, `20d`, whose `score` and `baseline` have `acc_up` alone.
- `down` is `null`, and `behind` is empty.

mlp-refinery-floods' entry, with made-up values, as it might be on the morning of Thu
Jun 24, 2027:

```json
{"name": "mlp-refinery-floods", "task": "refiner-moves", "type": "mlp", "category": "finance",
 "description": "MLP that predicts whether Valero, and five refiners averaged, go up over 20 trading days, from floods where refineries are",
 "started": "2026-12-21", "retired": null, "scored_days": 105, "down": null, "behind": [],
 "live": {"since": "2027-06-01", "version": "20270601_mlp-refinery-floods", "kind": "monthly", "fine_tune": null,
          "days": {"training": 4612, "stopping": 250, "first": "2008-01-02", "last": "2027-04-30"},
          "held_out": {"days": ["2026-05-04", "...", "2027-04-30"], "loss": 0.6874, "replaced_loss": null,
                       "baseline_loss": 0.6921, "reason": "monthly_refit"}},
 "attempts": {"total": 7, "went_live": 7},
 "score": {"loss": null, "auc_up": null, "auc_beats": null, "acc_up": 0.675},
 "baseline": {"loss": null, "auc_up": null, "auc_beats": null, "acc_up": 0.650},
 "holds": {"20d": {"days": 105, "score": {"acc_up": 0.675}, "baseline": {"acc_up": 0.650}}}}
```

The `held_out` days are cut short here: the listing gives all 250, May 4, 2026 to
Apr 30, 2027. Its 105 scored nights run from Dec 21, 2026, its `started`, to May 21,
2027. The newest 20 average 0.675, beside always calling up's 0.650. The version made
on the night of Jun 1, 2027 is live: the seventh of its 7 attempts, each of which went
live.

From format 20, a **chip equipment model**'s entry has only the fields every model's
has. There is one, formula-chip-equipment, its `type` `formula` and its `category`
`finance`. What's particular to it:

- `scored_days` counts its nights with a 3-day result.
- `score` and `baseline` are its `3d` hold's: `call_gain` and `call_wins`, beside
  `loss`, `auc_up`, `auc_beats` and `acc_up`, which are always `null`. The model's are
  over every scored night with a buy call since it started, and the baseline's over
  every scored night.
- `holds` are `3d` and `5d`, and from format 21 `20d`. Each has `days`, how many nights
  have a result on it, and its own `score` and `baseline`, of `call_gain` and
  `call_wins` alone.
- Before its first result, a hold is `{"days": 0, "score": null, "baseline": null}`.
  After that, until a night with a buy call has a result on it, its `score` is
  `{"call_gain": null, "call_wins": null}` while its `baseline` has numbers.
- The entry's own `score` and `baseline` go by the 3-day hold: both are `null` before
  its first result. After that, until a night with a buy call has one, `call_gain` and
  `call_wins` are `null` in `score` alone.
- `live.kind` is always `first`, as it never gets a new version. `live.since` is its
  first night, and `live.went_live_on` the day after. `live.days`, `live.fine_tune` and
  `live.held_out` are `null` or left out: it never trains, and has no go-live check.
- `attempts.total` and `attempts.went_live` are both 1.
- `down` is always `null`, and `behind` is always empty: it is never taken down.

formula-chip-equipment's entry in format 21, with made-up values, as it might be on the
morning of Sat, May 8, 2027:

```json
{"name": "formula-chip-equipment", "task": "chip-moves", "type": "formula", "category": "finance",
 "description": "Formula that says when to buy four chip equipment stocks, to sell them 3, 5 or 20 trading days later",
 "started": "2026-12-28", "retired": null, "scored_days": 87, "down": null, "behind": [],
 "live": {"since": "2026-12-28", "went_live_on": "2026-12-29", "kind": "first"},
 "attempts": {"total": 1, "went_live": 1},
 "score": {"loss": null, "auc_up": null, "auc_beats": null, "acc_up": null,
           "call_gain": 0.0098, "call_wins": 0.6667},
 "baseline": {"loss": null, "auc_up": null, "auc_beats": null, "acc_up": null,
              "call_gain": 0.0050, "call_wins": 0.6207},
 "holds": {"3d": {"days": 87, "score": {"call_gain": 0.0098, "call_wins": 0.6667},
                  "baseline": {"call_gain": 0.0050, "call_wins": 0.6207}},
           "5d": {"days": 85, "score": {"call_gain": 0.0135, "call_wins": 0.6111},
                  "baseline": {"call_gain": 0.0073, "call_wins": 0.5647}},
           "20d": {"days": 70, "score": {"call_gain": 0.0331, "call_wins": 0.7857},
                   "baseline": {"call_gain": 0.0142, "call_wins": 0.6714}}}}
```

Its 87 nights with a 3-day result run from Dec 28, 2026, its `started`, to May 3, 2027,
the 85 with a 5-day result to Apr 29, and the 70 with a 20-day result to Apr 8. 18 nights
had a buy call. Over 3 days the four made money after 12 of those 18, 0.6667, and after 54
of all 87 nights, 0.6207. Over 5 days they did after 11 of the 18, 0.6111, and after 48 of
all 85, 0.5647. 14 of the 18 have a 20-day result. Over 20 days the four made money after
11 of those 14, 0.7857, and after 47 of all 70, 0.6714.

From format 22, a **VIX model**'s entry has only the fields every model's has too. There
are three: trees-vix, boosted trees, `trees`; mlp-vix, an MLP, `mlp`; and formula-vix, a
`formula`. What's particular to them:

- `scored_days` counts its nights with a 5-day result, with a call or without one. A
  night the VIX closed exactly where it was isn't counted.
- `score` and `baseline` are its `5d` hold's: `acc_up`, beside `loss`, `auc_up` and
  `auc_beats`, which are always `null`. Both are over the same nights: every scored night
  with a call since it started.
- `holds` are `5d` and `20d`. Each has `days`, how many nights have a result on it,
  counted as `scored_days` is, and its own `score` and `baseline`, of `acc_up` alone.
- Before its first result, a hold is `{"days": 0, "score": null, "baseline": null}`.
  After that, until a call of its own has a result, its `score` and its `baseline` are
  both `{"acc_up": null}`. formula-vix can be there for months.
- The entry's own `score` and `baseline` go by the 5-day hold: both are `null` before its
  first result. After that, until a call has one, their `acc_up` is `null`.
- `live.kind` is `first` for its first version, then `monthly`. formula-vix's is always
  `first`, as it never gets a new version. `live.days` is what the live version learned
  from: how many days, the first and the last. It's `null` for formula-vix.
- `live.held_out` is `null` for all three: there's no go-live check.
- `attempts.total` always equals `attempts.went_live`: each monthly version goes live.
  formula-vix's are both 1.
- `down` is always `null`, and `behind` is always empty: it is never taken down.

formula-vix's entry, with made-up values, as it might be on the morning of Sat, May 8,
2027:

```json
{"name": "formula-vix", "task": "vix-moves", "type": "formula", "category": "finance",
 "description": "Formula that says on some nights that the VIX will close higher 5 and 20 trading days later",
 "started": "2027-01-04", "retired": null, "scored_days": 81, "down": null, "behind": [],
 "live": {"since": "2027-01-04", "went_live_on": "2027-01-05", "kind": "first"},
 "attempts": {"total": 1, "went_live": 1},
 "score": {"loss": null, "auc_up": null, "auc_beats": null, "acc_up": 0.6667},
 "baseline": {"loss": null, "auc_up": null, "auc_beats": null, "acc_up": 0.5556},
 "holds": {"5d": {"days": 81, "score": {"acc_up": 0.6667}, "baseline": {"acc_up": 0.5556}},
           "20d": {"days": 67, "score": {"acc_up": 0.7143}, "baseline": {"acc_up": 0.5714}}}}
```

Its 81 nights with a 5-day result run from Jan 4, 2027, its `started`, to Apr 30, and the
67 with a 20-day result to Apr 9. Apr 29 isn't one of the 81: the VIX closed exactly where
it was. On 5 days, 9 of the 81 nights had a call. It was right on 6 of those 9, 0.6667,
and the baseline on 5, 0.5556. On 20 days, 7 of the 67 did. It was right on 5 of those 7,
0.7143, and the baseline on 4, 0.5714.

**`format_version`** is a whole number: the layout every model report follows. A listing
without it is format 0.

| Version | What it added |
|---|---|
| 0 | the listing and the reports as first published |
| 1 | a history's `started`, `training_seconds` and `total_seconds` |
| 2 | a model's `down` and `behind`, and a track record's `down_days` and `down_in_a_row` |
| 3 | a task's `scores`; `top10_gain` and `top10_wins`, and an options model's `profit_auc` and its track record's columns for each hold; the `hold` of `down` and of each check in `behind`; and the picks |
| 4 | the listing's `average_days`; `down`'s `reason`, with `days` and `in_a_row` `null` where no check did it; and `live`'s `days` |
| 5 | a stock model's track record's columns for each hold and for Combined, and its `down_hold`; the `hold` of a stock model's `down` and of each check in its `behind`; and each model's `holds` |
| 6 | training again: a history's `trained_again`, `trained_again_seconds`, `stopping_tested_loss` and `stopping_again_loss`; a track record's `tested_` scores; `live`'s `fine_tune`; and `live`'s `days` counting both runs' days where the second run went live |
| 7 | the 5-minute task, `next-5-minutes`, and its reports' columns |
| 8 | a history's `studied_days`, `stopping_days`, `skipped_days`, `pending_days` and `trained_again_days` |
| 9 | a history's `unpicked_days`, and its `skipped_days` counted from the attempt's oldest day to learn from, not its first day to train or stop on |
| 10 | `live`'s `held_out` |
| 11 | a history's `reason`, and `live`'s `held_out`'s: why an attempt went live or was kept back, worked out for older rows too |
| 12 | the home-values task, `home-values`: its model's entry and reports by month, `live`'s `kind` `monthly`, and the `reason` `same_for_every_zip`; a rates model's `rates`, and its history's `rates` and `no_rates_<score>`; and a home-values model's predictions, for signed-in readers |
| 13 | each model's `type`, and the listing's `types`; the option-pairs task, `option-pairs`: its models' holds `20d` and `30d`, the score `top10_right`, a history's `kind` `check`, `held_out_days_30d` and `_30d` scores, and a track record's `_20d` and `_30d` columns, `pairs` and `all_gain`; and an option-pairs model's pairs, for signed-in readers |
| 14 | each model's `category`, and the listing's `categories`; the weather task, `weather-alerts`: its model's entry, with the hold `2w`, and its summary and reports by week, a history's `week`, `held_out_weeks` and `training_weeks`, a track record's `week` and `alerts`, and in both, `baseline_usual_loss` and `baseline_last_week_loss`; and a weather model's predictions for each state, for signed-in readers |
| 15 | NOAA's week-2 hazards outlook beside a weather model: a track record's `noaa_loss`, and a summary's `averages.noaa`; and a weather model's predictions for each state over its newest 53 predicted weeks, with each state's `alerts`, `noaa` and `noaa_risk` |
| 16 | the refiner task, `refiner-moves`: its models' entries, with the hold `20d` and `live`'s `held_out` with the `reason` `monthly_refit`, and their summary, with its `picks` and `averages.picks`; a history's `reason` `monthly_refit`, and `fitting_days` and `stopping_days` as counts; a track record's `picks` and each pick's columns, such as `VLO_chance`; and a refiner model's calls, for signed-in readers. Also the type `mlp`, with `types` listing only the types in use, and the weather task's `name`, "Alert counts" |
| 19 | `live`'s `went_live_on`, the date the live version went live |
| 20 | the chip equipment task, `chip-moves`: its model's entry, with the scores `call_gain` and `call_wins` and the holds `3d` and `5d`, and its summary, with its `picks`, `averages.holds` and `check`; a history's `kind` `first` and `reason` `fixed_rule`; a track record's `call`, and its `_3d` and `_5d` columns, each stock's among them, such as `KLAC_gain_3d`; and a chip equipment model's calls, for signed-in readers |
| 21 | a chip equipment model's 20-day hold: `20d` in its entry's `holds` and in its summary's `averages.holds` and `check.holds`, `20d_days` in the summary's `averages`, and the names ending `_20d` in its summary, its track record and its calls. Over the same 20 days, also one call option on each of its four stocks: `options` in the summary's `averages.holds.20d`, columns such as `KLAC_option_gain_20d` in the track record and the calls, and columns such as `KLAC_option_strike` in the calls |
| 22 | the VIX task, `vix-moves`: its models' entries, with the score `acc_up` and the holds `5d` and `20d`, and their summary, with its `averages.holds` and `check`; a history's `fitting_days` with no `stopping_days`; a track record's `close`, `call_5d`, `close_5d`, `call_20d` and `close_20d`; and a VIX model's calls, for signed-in readers. Also the type `trees` |
| 23 | trees-vix's and mlp-vix's expected move: `size_5d`, `moved_5d`, `size_20d` and `moved_20d` in their calls, and `size_miss` and `usual_size_miss` in their summary's `averages.holds` |

It goes up with any change to the reports' keys or columns, or to what a value means,
added columns included. A listing is published after every model's reports, so its
`format_version` holds for every report read after it.

## Response: a summary

`report` is an object: one model's summary. From format 14, `/model` and a weather
model's page read a weather model's summary, from format 16, `/model` and a refiner
model's page read a refiner model's, from format 20, `/model` and a chip equipment
model's page read a chip equipment model's, and from format 22, `/model` and a VIX model's
page read a VIX model's, all below. No page reads any other model's, so its fields are not
listed here.

A weather model's summary counts weeks:

| Field | |
|---|---|
| `status` | `new` until it has 13 scored weeks, then `live` |
| `average_days` | 13: how many of its latest scored weeks its averages take in, and how many it needs before it is no longer New |
| `averages` | its averages over its latest 13 scored weeks, or all of them while it has fewer: `days` and `2w_days`, how many weeks they take in; `model`, the model's `loss` and `loss_2w`, and `alerts`, the average over those same weeks of each week's total flood alerts in the 48 states together, the track record's `alerts`: 900 for weeks of 900, 1,200 and 600, and `null` before the first scored week; `baseline`, the baseline's `loss` and `loss_2w`, the better guess each week; `usual` and `last_week`, each simple guess's `loss` and `loss_2w`; and from format 15, beside them, `noaa`, NOAA's outlook's, over weeks of its own, below |
| `trend` | one entry per scored week, up to 52: `day`, that week's Monday, as a track record's `week` names it; `score`, the model's `loss`; and `baseline`, the baseline's `loss`. Each is averaged over up to 13 scored weeks, ending with that week |

Its one hold is `2w`, so `2w_days` is the same as `days`, and each `loss_2w` the same as
its `loss`. linear-flood-alerts' summary, with the same 4 scored weeks as its entry in
the listing above:

```json
{"status": "new", "average_days": 13,
 "averages": {"days": 4, "2w_days": 4,
              "model": {"loss": 0.912, "loss_2w": 0.912, "alerts": 280.25},
              "baseline": {"loss": 1.016, "loss_2w": 1.016},
              "usual": {"loss": 1.016, "loss_2w": 1.016},
              "last_week": {"loss": 1.145, "loss_2w": 1.145}},
 "trend": [{"day": "2026-11-16", "score": {"loss": 0.981}, "baseline": {"loss": 1.052}},
           {"day": "2026-11-23", "score": {"loss": 0.9275}, "baseline": {"loss": 1.02}},
           {"day": "2026-11-30", "score": {"loss": 0.9307}, "baseline": {"loss": 1.0237}},
           {"day": "2026-12-07", "score": {"loss": 0.912}, "baseline": {"loss": 1.016}}]}
```

From format 15, `averages` also has `noaa`, NOAA's outlook's, beside `usual` and
`last_week`. It averages weeks of its own:

| Field | |
|---|---|
| `loss` | NOAA's average loss over the latest 13 scored weeks that have a `noaa_loss`, and `null` before the first such week |
| `loss_2w` | the same, on its one hold, `2w` |
| `weeks` | how many weeks that is |
| `model_loss` | the model's average loss over those same weeks |

Compare `model_loss` with `noaa.loss`, not `averages.model.loss`, and say "over {weeks}
weeks". With the format 15 track record below, whose `noaa_loss` is 0.958, empty, 0.962
and 0.857 for its 4 weeks, the same summary has:

```json
"noaa": {"loss": 0.9257, "loss_2w": 0.9257, "weeks": 3, "model_loss": 0.9247}
```

Both are over the weeks of Nov 16, Nov 30 and Dec 7. The model's own `loss`, 0.912, takes
in the week of Nov 23 too.

From format 16, a refiner model's summary counts nights. It has the fields of the
model's entry in the listing, and:

| Field | |
|---|---|
| `picks` | the picks it calls, each an `id` and a `name`, in the order its page offers them: `VLO`, Valero, then `refiners5`, Five refiners. gnn-refinery-floods has `VLO` alone |
| `status` | `new` until it has 20 scored nights, then `live`, or `retired` for a retired model |
| `average_days` | 20: how many of its latest scored nights `averages.model` and `averages.baseline` take in, and how many it needs before it is no longer New |
| `averages` | `days` and `20d_days`, how many scored nights `model` and `baseline` take in; `model`, the model's `acc_up`, and `baseline`, always calling up's, each `{"acc_up": ...}`; and `picks`, each pick's figures over every scored night, keyed by its `id`, below |
| `trend` | one entry per scored night, up to the last 60: `day`, the night; `score`, the model's `acc_up`; and `baseline`, always calling up's `acc_up`. Each is averaged over up to 20 scored nights, ending with that night |

Its one hold is `20d`, so `20d_days` is the same as `days`. Each pick in
`averages.picks` has, over every scored night:

| Key | What it is |
|---|---|
| `name` | the pick's name |
| `nights` | how many nights have a result |
| `right` | the share of them called right |
| `always_up` | the share of them the pick went up: always up's score |
| `leaned_up_nights` | how many nights the floods pushed the call toward up |
| `rose_leaned_up` | the share of those nights the pick went up |
| `other_nights` | how many nights they didn't |
| `rose_other` | the share of those nights the pick went up |
| `windows` | `nights` divided by 20, rounded down: the separate 20-day windows so far |

The floods pushed the call toward up on a night the model gave the pick a higher chance
of going up than its no-floods copy did. Nights next to each other share most of their
20 days, so `windows` counts the separate 20-day windows. About 12 fit in a year, a
number the summary doesn't give.

mlp-refinery-floods' summary, with made-up values, with the same 105 scored nights as
its entry in the listing above. The fields from its entry are left out here, and its
`trend` is cut short: it has 60 entries, Feb 26 to May 21, 2027.

```json
{"picks": [{"id": "VLO", "name": "Valero"}, {"id": "refiners5", "name": "Five refiners"}],
 "status": "live", "average_days": 20,
 "averages": {"days": 20, "20d_days": 20,
              "model": {"acc_up": 0.675}, "baseline": {"acc_up": 0.650},
              "picks": {"VLO": {"name": "Valero", "nights": 105, "right": 0.571, "always_up": 0.543,
                                "leaned_up_nights": 39, "rose_leaned_up": 0.667, "other_nights": 66,
                                "rose_other": 0.470, "windows": 5},
                        "refiners5": {"name": "Five refiners", "nights": 105, "right": 0.552, "always_up": 0.562,
                                      "leaned_up_nights": 36, "rose_leaned_up": 0.639, "other_nights": 69,
                                      "rose_other": 0.522, "windows": 5}}},
 "trend": [{"day": "2027-02-26", "score": {"acc_up": 0.45}, "baseline": {"acc_up": 0.375}},
           "...",
           {"day": "2027-05-21", "score": {"acc_up": 0.675}, "baseline": {"acc_up": 0.650}}]}
```

Valero was called right on 60 of its 105 nights, 0.571, and went up on 57 of them,
0.543. The floods pushed its call toward up on 39 nights, and it went up on 26 of those,
0.667, against 31 of the other 66, 0.470. Its 105 nights make 5 separate 20-day windows.

From format 20, a chip equipment model's summary counts nights too. It has the fields of
the model's entry in the listing, and:

| Field | |
|---|---|
| `status` | `new` until it has 20 nights with a 3-day result, then `live`, or `retired` for a retired model |
| `average_days` | `null`: its averages take in every scored night since it started |
| `picks` | the four stocks, each an `id` and a `name`: `AMAT`, Applied Materials; `KLAC`, KLA; `LRCX`, Lam Research; and `TER`, Teradyne |
| `averages` | `days` and `3d_days`, how many nights have a 3-day result, `5d_days`, how many have a 5-day one, and from format 21 `20d_days`, how many have a 20-day one; `model`, the model's scores, and `baseline`, the baseline's: `call_gain` and `call_wins`, the 3-day hold's, and each again for every hold, ending `_3d`, `_5d` and from format 21 `_20d`; and `holds`, each hold's figures, keyed `3d`, `5d` and from format 21 `20d`, below |
| `check` | a test on past years, before it started, below |
| `trend` | one entry per night with a 3-day result, up to the newest 60: `day`, the night, and `score` and `baseline`, the model's and the baseline's scores, named as in `averages`. Each is averaged from the first scored night to that one |

Each hold in `averages.holds` has:

| Key | What it is |
|---|---|
| `days` | how many nights have a result on the hold |
| `call_nights` | how many of them had a buy call |
| `trades` | how many separate trades those buy calls make: the next one counts once its buy day is after the last one's sell day |
| `picks` | each stock's averages, keyed by its `id`: its `name`; `call_gain`, its average gain after a buy call; and `gain`, its average gain after every scored night |
| `options` | from format 21, in `20d` alone: what one call option on each stock made over the same 20 days, below |

Nights next to each other share most of their days, so `trades` counts the separate
trades. Everything but `options` is about the shares. In `options`, a gain is a share of
what the call option cost, so `-1` is all of it lost:

| Key | What it is |
|---|---|
| `days` | how many nights have a result for the call options |
| `call_nights` | how many of them had a buy call |
| `score` | `call_gain`, the average gain of one call option on each of the four after a buy call, and `call_wins`, the share of those nights the four call options, averaged, made money |
| `baseline` | the same two after every night with a result, with a buy call or without one |
| `picks` | each stock's averages, keyed by its `id`: its `name`, `call_gain`, its call option's average gain after a buy call, and `gain`, its average gain after every night with a result |

What is `null`, and when:

- `averages` is there from the first night. Before a hold's first result, its counts are
  0, and its scores and each stock's gains are `null`.
- After that, until a night with a buy call has a result on it, `call_nights` and
  `trades` are 0, and the model's scores and each stock's `call_gain` are `null`. The
  baseline's scores and each stock's `gain` are numbers.
- `options` goes the same way, by its own `days` and `call_nights`.
- `trend` is empty before the first 3-day result. The numbers in its `score` are `null`
  until a night with a buy call has a result. Its `_5d` numbers are `null` on a night
  with no 5-day result yet, as the newest two are, and from format 21 its `_20d` numbers
  on a night with no 20-day result yet, as the newest 17 are.

`check` is a test on past years, not the model's own calls:

| Key | What it is |
|---|---|
| `first`, `last` | the first and the last day it covers |
| `copies` | how many copies of the test were made. A copy is the same test with its dates mixed up, so whatever it makes is luck |
| `holds` | how the test did on each hold, keyed `3d`, `5d` and from format 21 `20d`, below |

Each hold in `check.holds` has:

| Key | What it is |
|---|---|
| `trades` | how many separate trades the test made |
| `gain` | their average gain after costs, as a share |
| `wins` | the share of them that made money |
| `baseline_trades`, `baseline_gain`, `baseline_wins` | the same three for buying the four every morning |
| `copies_as_good` | the share of its copies that made as much: `0.011` is 11 of 1,000. The fewer, the better |
| `years` | one entry per year: `year`, and that year's `trades`, `gain`, `wins` and `baseline_gain` |

On every hold the test is with the shares: there are no option prices from those years.
Each hold also has `passes` and `recent`, which nothing on the site reads.

formula-chip-equipment's summary in format 21, with the same nights as its entry in the
listing above. Its values are made up, but for `check`'s, which may differ a little from
the api's. The fields from its entry are left out here, and so are `passes` and `recent`.
Each `years` is cut to the newest, and `trend`, which has 60 entries, Feb 5 to May 3,
2027, to the newest three:

```json
{"status": "live", "average_days": null,
 "picks": [{"id": "AMAT", "name": "Applied Materials"}, {"id": "KLAC", "name": "KLA"},
           {"id": "LRCX", "name": "Lam Research"}, {"id": "TER", "name": "Teradyne"}],
 "averages": {"days": 87, "3d_days": 87, "5d_days": 85, "20d_days": 70,
              "model": {"call_gain": 0.0098, "call_wins": 0.6667, "call_gain_3d": 0.0098,
                        "call_wins_3d": 0.6667, "call_gain_5d": 0.0135, "call_wins_5d": 0.6111,
                        "call_gain_20d": 0.0331, "call_wins_20d": 0.7857},
              "baseline": {"call_gain": 0.0050, "call_wins": 0.6207, "call_gain_3d": 0.0050,
                           "call_wins_3d": 0.6207, "call_gain_5d": 0.0073, "call_wins_5d": 0.5647,
                           "call_gain_20d": 0.0142, "call_wins_20d": 0.6714},
              "holds": {"3d": {"days": 87, "call_nights": 18, "trades": 5,
                               "picks": {"AMAT": {"name": "Applied Materials", "call_gain": 0.0081, "gain": 0.0052},
                                         "KLAC": {"name": "KLA", "call_gain": 0.0139, "gain": 0.0036},
                                         "LRCX": {"name": "Lam Research", "call_gain": 0.0094, "gain": 0.0061},
                                         "TER": {"name": "Teradyne", "call_gain": 0.0078, "gain": 0.0051}}},
                        "5d": {"days": 85, "call_nights": 18, "trades": 5,
                               "picks": {"AMAT": {"name": "Applied Materials", "call_gain": 0.0112, "gain": 0.0081},
                                         "KLAC": {"name": "KLA", "call_gain": 0.0223, "gain": 0.0047},
                                         "LRCX": {"name": "Lam Research", "call_gain": 0.0096, "gain": 0.0088},
                                         "TER": {"name": "Teradyne", "call_gain": 0.0109, "gain": 0.0076}}},
                        "20d": {"days": 70, "call_nights": 14, "trades": 2,
                                "picks": {"AMAT": {"name": "Applied Materials", "call_gain": 0.0288, "gain": 0.0121},
                                          "KLAC": {"name": "KLA", "call_gain": 0.0436, "gain": 0.0156},
                                          "LRCX": {"name": "Lam Research", "call_gain": 0.0274, "gain": 0.0163},
                                          "TER": {"name": "Teradyne", "call_gain": 0.0326, "gain": 0.0128}},
                                "options": {"days": 70, "call_nights": 14,
                                            "score": {"call_gain": 0.1214, "call_wins": 0.7857},
                                            "baseline": {"call_gain": 0.0387, "call_wins": 0.5571},
                                            "picks": {"AMAT": {"name": "Applied Materials", "call_gain": 0.1051, "gain": 0.0302},
                                                      "KLAC": {"name": "KLA", "call_gain": 0.1629, "gain": 0.0418},
                                                      "LRCX": {"name": "Lam Research", "call_gain": 0.0987, "gain": 0.0455},
                                                      "TER": {"name": "Teradyne", "call_gain": 0.1189, "gain": 0.0373}}}}}},
 "check": {"first": "2016-01-04", "last": "2026-12-24", "copies": 1000,
           "holds": {"3d": {"trades": 294, "gain": 0.008834, "wins": 0.598639, "baseline_trades": 2758,
                            "baseline_gain": 0.003363, "baseline_wins": 0.548949, "copies_as_good": 0.011,
                            "years": ["...", {"year": 2026, "trades": 22, "gain": 0.024995, "wins": 0.772727,
                                              "baseline_gain": 0.000746}]},
                     "5d": {"trades": 203, "gain": 0.011253, "wins": 0.600985, "baseline_trades": 2756,
                            "baseline_gain": 0.006202, "baseline_wins": 0.578737, "copies_as_good": 0.062,
                            "years": ["...", {"year": 2026, "trades": 15, "gain": 0.011465, "wins": 0.6,
                                              "baseline_gain": 0.00276}]},
                     "20d": {"trades": 74, "gain": 0.055474, "wins": 0.662162, "baseline_trades": 2741,
                             "baseline_gain": 0.027333, "baseline_wins": 0.622036, "copies_as_good": 0.002,
                             "years": ["...", {"year": 2026, "trades": 5, "gain": 0.15427, "wins": 0.8,
                                               "baseline_gain": 0.010049}]}}},
 "trend": ["...",
           {"day": "2027-04-29",
            "score": {"call_gain": 0.0098, "call_wins": 0.6667, "call_gain_3d": 0.0098,
                      "call_wins_3d": 0.6667, "call_gain_5d": 0.0135, "call_wins_5d": 0.6111,
                      "call_gain_20d": null, "call_wins_20d": null},
            "baseline": {"call_gain": 0.0055, "call_wins": 0.6353, "call_gain_3d": 0.0055,
                         "call_wins_3d": 0.6353, "call_gain_5d": 0.0073, "call_wins_5d": 0.5647,
                         "call_gain_20d": null, "call_wins_20d": null}},
           {"day": "2027-04-30",
            "score": {"call_gain": 0.0098, "call_wins": 0.6667, "call_gain_3d": 0.0098,
                      "call_wins_3d": 0.6667, "call_gain_5d": null, "call_wins_5d": null,
                      "call_gain_20d": null, "call_wins_20d": null},
            "baseline": {"call_gain": 0.0051, "call_wins": 0.6279, "call_gain_3d": 0.0051,
                         "call_wins_3d": 0.6279, "call_gain_5d": null, "call_wins_5d": null,
                         "call_gain_20d": null, "call_wins_20d": null}},
           {"day": "2027-05-03",
            "score": {"call_gain": 0.0098, "call_wins": 0.6667, "call_gain_3d": 0.0098,
                      "call_wins_3d": 0.6667, "call_gain_5d": null, "call_wins_5d": null,
                      "call_gain_20d": null, "call_wins_20d": null},
            "baseline": {"call_gain": 0.0050, "call_wins": 0.6207, "call_gain_3d": 0.0050,
                         "call_wins_3d": 0.6207, "call_gain_5d": null, "call_wins_5d": null,
                         "call_gain_20d": null, "call_wins_20d": null}}]}
```

Its 18 nights with a buy call make 5 separate trades on the 3 and the 5-day hold, and the
14 of them with a 20-day result make 2 on that one. On the 3-day hold, KLA made 1.39% on
average after a buy call, against 0.36% after every night. On the 20-day hold, the four
made 3.31% on average after a buy call, against 1.42% after every night, and one call
option on each of them made 12.14%, against 3.87%. In `trend`, the newest two nights, Apr
30 and May 3, have no 5-day result yet, and none of the three here has a 20-day one. In
the test on past years, 11 of the 1,000 copies made as much on the 3-day hold, 62 on the
5-day hold and 2 on the 20-day hold.

From format 22, a VIX model's summary counts nights too. It has the fields of the model's
entry in the listing, and:

| Field | |
|---|---|
| `status` | `new` until it has 20 nights with a 5-day result, with a call or without one, then `live`, or `retired` for a retired model |
| `average_days` | `null`: its averages take in every scored night since it started |
| `averages` | `days` and `5d_days`, how many nights have a 5-day result, and `20d_days`, how many have a 20-day one; `model`, the model's `acc_up`, and `baseline`, the baseline's: the 5-day hold's, and again for each hold, `acc_up_5d` and `acc_up_20d`; and `holds`, keyed `5d` and `20d`, each hold's `days`, how many nights have a result on it, and `call_nights`, how many of them had a call |
| `check` | a test on past years, before it started, below |
| `trend` | one entry per night with a 5-day result, up to the newest 60: `day`, the night, and `score` and `baseline`, the model's and the baseline's scores, named as in `averages`. Each is averaged from the first scored night to that one |

What is `null`, and when:

- `averages` is there from the first night. Before a hold's first result, its counts are
  0, and its scores are `null`.
- After that, until a call has a result on it, its `call_nights` is 0, and its scores are
  still `null`: the baseline's too, as it's scored on the same nights.
- `trend` is empty before the first 5-day result. Its `acc_up_20d` is `null` on a night
  with no 20-day result yet, as on the newest 14 below.

From format 23, each of trees-vix's and mlp-vix's `holds` also has two figures in VIX
points, over the nights with a result on the hold, each `null` before the first:

| Key | What it is |
|---|---|
| `size_miss` | how far its expected move was off on average |
| `usual_size_miss` | how far the usual move was off on average, on the same nights |

formula-vix's have neither.

`check` is a test on past years, not the model's own calls:

| Key | What it is |
|---|---|
| `first`, `last` | the first and the last day it covers |
| `holds` | how the test did on each hold, keyed `5d` and `20d`, below |

Each hold in `check.holds` has:

| Key | What it is |
|---|---|
| `nights` | how many nights it takes in: every one for trees-vix and mlp-vix, 7,776 on the 5-day hold, and the ones with a call for formula-vix, 899 |
| `acc_up`, `baseline_acc_up` | the share of them the model was right on, and the baseline |
| `years_ahead`, `years_behind` | how many years it was ahead of the baseline, and behind it. A year it was level in, or had no call in, is in neither |
| `years` | one entry per year, oldest first: `year`, and that year's `nights`, `acc_up` and `baseline_acc_up`. In a year with no call, `nights` is 0 and the other two are `null` |
| `shared` | `nights`, `acc_up` and `baseline_acc_up` again, on the nights formula-vix made a call alone, so that the three can be compared. For formula-vix, they're the same as its own |

For trees-vix and mlp-vix, each month of the test was called by a version that had learned
only from the months before it.

formula-vix's summary, with the same nights as its entry in the listing above. Its values
are made up, but for `check`'s, which may differ a little from the api's. The fields from
its entry are left out here. Each `years` is cut to the newest of its 31, and `trend`,
which has 60 entries, Feb 3 to Apr 30, 2027, to the newest:

```json
{"status": "live", "average_days": null,
 "averages": {"days": 81, "5d_days": 81, "20d_days": 67,
              "model": {"acc_up": 0.6667, "acc_up_5d": 0.6667, "acc_up_20d": 0.7143},
              "baseline": {"acc_up": 0.5556, "acc_up_5d": 0.5556, "acc_up_20d": 0.5714},
              "holds": {"5d": {"days": 81, "call_nights": 9}, "20d": {"days": 67, "call_nights": 7}}},
 "check": {"first": "1996-01-02", "last": "2026-12-29",
           "holds": {"5d": {"nights": 899, "acc_up": 0.686318, "baseline_acc_up": 0.63515,
                            "years_ahead": 11, "years_behind": 6,
                            "years": ["...", {"year": 2026, "nights": 28, "acc_up": 0.642857, "baseline_acc_up": 0.75}],
                            "shared": {"nights": 899, "acc_up": 0.686318, "baseline_acc_up": 0.63515}},
                     "20d": {"nights": 898, "acc_up": 0.738307, "baseline_acc_up": 0.63029,
                             "years_ahead": 12, "years_behind": 2,
                             "years": ["...", {"year": 2026, "nights": 28, "acc_up": 0.607143, "baseline_acc_up": 0.607143}],
                             "shared": {"nights": 898, "acc_up": 0.738307, "baseline_acc_up": 0.63029}}}},
 "trend": ["...",
           {"day": "2027-04-30",
            "score": {"acc_up": 0.6667, "acc_up_5d": 0.6667, "acc_up_20d": null},
            "baseline": {"acc_up": 0.5556, "acc_up_5d": 0.5556, "acc_up_20d": null}}]}
```

In the test on past years, formula-vix was right on 68.6% of its 899 calls on the 5-day
hold, and the baseline on 63.5% of the same nights. On those 899 nights, trees-vix was
right on 67.4% and mlp-vix on 68.2%, which their own summaries give as `shared`.

## Response: a history

A CSV string with a header row, oldest night first. Each row is one nightly attempt:

- `day`, the night it was trained;
- `kind`, `nightly` for a nightly update or `weekly` for a weekly retrain, or from
  format 12, `monthly`, a home-values model's monthly retrain, as from format 16 a
  refiner model's monthly attempt is, or from format 13, `check`, a formula's go-live
  check, or from format 20, `first`, a chip equipment model's one version, as from
  format 22 a VIX model's first is, with `monthly` for those after it;
- `went_live`, `true` when it replaced the live version;
- `attempt`, the attempt's name: its night and the model's, e.g. `20261029_pt-gnn`;
- `held_out_days`, the days it was tested on, the newest whose results were known,
  which it never trained on: each `YYYY-MM-DD`, a space between them, e.g.
  `2026-10-20 2026-10-21 2026-10-22`;
- `training_days`, how many earlier days it trained on or used to decide when to stop,
  as one count;
- `started`, when the attempt began, in UTC with its offset, e.g.
  `2026-10-16T07:58:10+00:00`;
- `training_seconds`, the time spent training, reading the days included, to one
  decimal;
- `total_seconds`, from `started` until the attempt's scores are known, so its training
  and then scoring the held-out days for the attempt and for the live version, to one
  decimal;
- each score of the attempt, of the live version and of the baseline, loss's three
  parts among them, all on the same held-out days: `attempt_<score>`, `live_<score>`
  and `baseline_<score>`.

`started`, `training_seconds` and `total_seconds` are empty for attempts made before
2026-10-15. From format 3, a history carries every score its task names, an options
model's as its plain scores, which decide what goes live. From format 5 a stock model's
history is as it was: an attempt is still judged on the 1-day hold alone.

From format 6, `trained_again`: `true` when the attempt beat the baseline and then
trained again with its held-out days before it went live, and `false` when it was
kept back or went live as it was tested. It is empty for attempts made before format
6, which the live version's loss judged too. The live version's scores are then those
of the version as it was tested, before it trained again, so none of the held-out days
is one it learned. Three more columns, empty where there was no second run:

- `trained_again_seconds`, how long the second run trained, to one decimal. It is set
  whenever a second run trained, even one that failed its check or was stopped by the
  night's deadline: `trained_again` is `false` then, and the version as it was tested
  went live. It is empty where no second run trained: an attempt kept back, a night
  with no time left to start one, and every attempt before format 6. It is the
  training alone: the check after it is in no column. `training_seconds` and
  `total_seconds` stay the first run's;
- `stopping_tested_loss` and `stopping_again_loss`, the first and the second run's
  loss on the days the first run stopped on, the check the listing's
  `live.fine_tune` reports.

From format 8, five lists of days, each `YYYY-MM-DD` with a space between them, as in
`held_out_days`, and empty for attempts made before format 8:

- `studied_days`, the days it trained on;
- `stopping_days`, the days used to decide when to stop, which it never trained on;
- `skipped_days`, the trading days from its oldest day to learn from up to its last
  held-out day that it left out, because their data was incomplete;
- `pending_days`, the trading days after its last held-out day, up to its own night,
  whose results weren't in yet;
- `trained_again_days`, the days its second run trained on: the held-out days and 3
  older days drawn from `studied_days`. It is set whenever `trained_again_seconds`
  is, and empty where there was no second run.

From format 9, `unpicked_days`, the older days a nightly update's random draw left
out: of the latest 100 days with results, less the held-out ones, those in neither
`studied_days` nor `stopping_days`. It is empty for a weekly retrain, which uses them
all, and for an update while there are no more older days than its draw takes. Also
from format 9, `skipped_days` counts from the attempt's oldest day to learn from, the
first of those 100 days, rather than from its first day to train or stop on. For a
model with holds, the lists are its 1-day hold's.

tables-gnn-prices has a row a week, its `kind` always `weekly`. Each attempt trains on 400
days, uses the 100 after them to decide when to stop, and is tested on the newest 3. Its
`unpicked_days` are the two days it leaves out, one before those 100 and one before its
held-out days, since each one's result comes from the first day of the next group.

From format 11, `reason`, after `went_live`: why the attempt went live or was kept
back.

| `reason` | The attempt |
|---|---|
| `ahead_of_baseline` | went live: its loss was 0.0005 or more below the baseline's |
| `behind_baseline` | was kept back: it wasn't ahead of the baseline |
| `same_for_every_stock` | was kept back: it was ahead of the baseline, but gave every stock the same answer |
| `same_for_every_zip` | from format 12, a home-values model's: was kept back, though it beat the better simple guess, for giving every ZIP code the same prediction for one of its holds |
| `monthly_refit` | from format 16, a refiner model's, and from format 22, trees-vix's and mlp-vix's: went live on schedule, as each monthly version does, with no test to pass |
| `fixed_rule` | from format 20, a chip equipment model's, and from format 22, formula-vix's: its one version, a formula that never trains, went live with no go-live check |

Rows from before format 11 have a `reason` too, worked out from their losses. Where the
rule then decided otherwise, they have what it decided: `ahead_of_live`, it went live for
beating the live version, not the baseline; `behind_live`, it was kept back for losing
to the live version, though ahead of the baseline; or `first`, a model's first version,
which went live though not ahead of the baseline.

From format 12, a rates model's history has `rates`, just before the `no_rates_<score>`
columns: `true` when the night's new version reads the three rates, and `false` when it
doesn't. Its last columns are four `no_rates_<score>`: four of its `attempt_<score>`
scores again, with the three rates hidden, set to zero as on a day without them. Each
scores the same new version on the same held-out days, so the two show what the rates
add. They are empty where `rates` is `false`. tables-gnn-rates has `no_rates_loss`,
`no_rates_auc_up`, `no_rates_auc_beats` and `no_rates_acc_up`, and tables-options-rates
`no_rates_loss`, `no_rates_profit_auc`, `no_rates_top10_gain` and `no_rates_top10_wins`.

From format 12, a home-values model's history has a row per **monthly retrain**: a new
version built from scratch on the first nightly run after a new housing market month
counts, from the 20th of the month after it. October 2026 counts from Nov 20, 2026. Its
columns, in order:

| Columns | |
|---|---|
| `day` | as above |
| `month` | the housing market month the new version predicts from, as `YYYY-MM-01`: `2026-10-01` for the first |
| `kind`, `went_live`, `reason`, `attempt` | as above. `kind` is always `monthly` |
| `held_out_months` | its 3 test months, each `YYYY-MM-01` with a space between them, the newest whose 1-month change was known, which it never trained on |
| `training_months`, `studied_months`, `stopping_months` | as `training_days`, `studied_days` and `stopping_days`, in months |
| `started`, `training_seconds`, `total_seconds` | as above |
| `zips` | how many ZIP codes the 1-month hold was scored on, counted once for each test month: about 3 times one month's count |
| `zips_3m`, `zips_12m` | the same for the 3 and 12-month holds |
| `attempt_loss`, `attempt_loss_3m`, `attempt_loss_12m` | the new version's loss on the test months, on the 1, 3 and 12-month holds |
| `live_loss`, `live_loss_3m`, `live_loss_12m` | the same for the version in charge, empty for the first |
| `baseline_loss`, `baseline_loss_3m`, `baseline_loss_12m` | the better simple guess's |
| `no_change_loss`, `no_change_loss_3m`, `no_change_loss_12m`, `carried_loss`, `carried_loss_3m`, `carried_loss_12m` | each simple guess's |

Its `reason` is `ahead_of_baseline` where its 1-month loss on the test months beat the
better simple guess's, and it went live; `behind_baseline` where it didn't, and it was
kept back; or `same_for_every_zip`. The `_3m` columns cover only the oldest test month:
July's change to October, for the retrain made from October 2026's values. So `zips_3m`
is one month's count. The `_12m` columns are always empty, since no test month's
12-month change is known yet.

From format 13, an option-pairs model's history has a row per go-live check: `kind` is
`check` for tables-pairs, and `weekly` for the weekly retrains of tables-pairs-trained
and tables-pairs-lstm. It has the columns above, and:

- `held_out_days` are the nights the 20-day hold was checked on, and
  `held_out_days_30d` the 30-day hold's;
- each `attempt_`, `live_` and `baseline_` score is the 20-day hold's, and comes again
  ending `_30d`: `attempt_top10_right_30d` and so on;
- `training_days` and `studied_days` are empty for tables-pairs.

From format 14, a weather model's history has a row per run, oldest first: one each
Monday night, and its first, whatever night that was. Its columns, in order:

| Columns | |
|---|---|
| `day` | the night it ran, named by that night's day, as `YYYY-MM-DD`: the run early Tuesday, Dec 22, 2026, UTC, has `2026-12-21`, the Monday |
| `week` | the newest finished week it learned from, as its Monday. It predicts the week two weeks later, `week` plus 14 days: that run has `week` `2026-12-14`, and predicts the week of Dec 28 |
| `kind`, `went_live`, `reason`, `attempt` | as above. `kind` is always `weekly` |
| `held_out_weeks` | the weeks it was tested on, which it never trained on, each its Monday, with a space between them |
| `training_weeks` | as `training_days`, in weeks |
| `started`, `training_seconds`, `total_seconds` | as above |
| `attempt_loss` | the new version's loss on its held-out weeks |
| `baseline_loss` | the baseline's |
| `baseline_usual_loss`, `baseline_last_week_loss` | each simple guess's |

Only a history's `week` is the newest finished week. A track record's `week`, and the
predictions', is the week predicted. The first run works the same way: the run early
Saturday, Dec 19, 2026, UTC, builds the night of Friday, Dec 18, so it has `day`
`2026-12-18` and `week` `2026-12-07`, and predicts the week of Dec 21.

It has no `live_loss`. Its `reason` is `ahead_of_baseline` where its loss on its held-out
weeks beat the baseline's, and it went live, or `behind_baseline` where it didn't, and it
was kept back.

```
day,week,kind,went_live,reason,attempt,held_out_weeks,training_weeks,started,training_seconds,total_seconds,attempt_loss,baseline_loss,baseline_usual_loss,baseline_last_week_loss
2026-11-09,2026-11-02,weekly,true,ahead_of_baseline,20261109_linear-flood-alerts,2026-10-19 2026-10-26 2026-11-02,563,2026-11-10T03:12:44+00:00,52.6,71.3,0.947,1.038,1.038,1.192
2026-11-16,2026-11-09,weekly,false,behind_baseline,20261116_linear-flood-alerts,2026-10-26 2026-11-02 2026-11-09,564,2026-11-17T03:11:58+00:00,53.4,72.1,1.046,1.029,1.029,1.177
```

From format 16, a refiner model's history has a row per monthly attempt, oldest first:
its first, whatever night that was, then one on the first night of each month. Each
attempt is a new version, built from scratch, and it goes live at once: there's no test
it has to pass first. Its columns, in order:

| Columns | |
|---|---|
| `day` | the night it was trained, as above |
| `kind`, `went_live`, `reason`, `attempt` | as above. `kind` is `monthly`, `went_live` is `true`, and `reason` is `monthly_refit`: it went live on schedule |
| `fitting_days` | how many days it trained on, as one count |
| `stopping_days` | how many days it was validated on, as one count: the days that decided when it stopped, which it never trained on |
| `started`, `training_seconds`, `total_seconds` | as above |
| `attempt_loss` | its loss on its validation days |
| `baseline_loss` | its no-floods copy's loss on the same days |

Here `fitting_days` and `stopping_days` are counts, not lists: a refiner model's history
lists no days. The listing's `live.held_out.days` lists the live version's validation
days. The no-floods copy is the same model, trained with every flood number set to 0. It
is the baseline in the history alone: in the listing and the track record, the baseline
is always calling up. The history has no `live_loss`, and no `acc_up`: a night's calls
are scored in the track record, once their 20 trading days are over.

mlp-refinery-floods' attempt on the night of Tue, Jun 1, 2027, with made-up values. It
trained on 4,612 days and was validated on 250, and its loss on them, 0.6874, was below
its no-floods copy's, 0.6921:

```
day,kind,went_live,reason,attempt,fitting_days,stopping_days,started,training_seconds,total_seconds,attempt_loss,baseline_loss
2027-06-01,monthly,true,monthly_refit,20270601_mlp-refinery-floods,4612,250,2027-06-02T05:41:12+00:00,231.4,249.0,0.6874,0.6921
```

From format 20, a chip equipment model's history has one row, its one version's, since
it never trains. Its `day` is the model's first night, its `kind` `first`, its
`went_live` `true` and its `reason` `fixed_rule`. Its scores are in the track record. No
page of the site reads this history. formula-chip-equipment's:

```
day,kind,went_live,reason,attempt
2026-12-28,first,true,fixed_rule,20261228_formula-chip-equipment
```

From format 22, a VIX model's history has a row per version, oldest first: its first, then
for trees-vix and mlp-vix, one on the first night of each month. formula-vix never trains,
so it has one row. Its columns, in order:

| Columns | |
|---|---|
| `day` | the night it was made, as above |
| `kind`, `went_live`, `reason`, `attempt` | as above. `kind` is `first`, then `monthly`. `went_live` is always `true`, and `reason` is `monthly_refit`, or `fixed_rule` for formula-vix |
| `fitting_days` | how many days it trained on, as one count. Empty for formula-vix |
| `started`, `training_seconds`, `total_seconds` | as above. `training_seconds` is empty for formula-vix |

It has no scores: they're in the track record. No page of the site reads this history.
With made-up values, trees-vix's version made on the night of Mon, May 3, 2027:

```
day,kind,went_live,reason,attempt,fitting_days,started,training_seconds,total_seconds
2027-05-03,monthly,true,monthly_refit,20270503_trees-vix,9100,2027-05-04T07:10:00+00:00,41.5,63.0
```

formula-vix's one row:

```
2027-01-04,first,true,fixed_rule,20270104_formula-vix,,2027-01-05T07:10:00+00:00,,2.5
```

## Response: a track record

A CSV string with a header row, oldest day first. Each row is one day the model
predicted, written once that day is scored: `day`; `version`, the version that
predicted it, as the history names it in `attempt`; each score as `<score>`, loss's
three parts among them; and the baseline's as `baseline_<score>`. A day the model was
not running has no row.

From format 2, `down_days` and `down_in_a_row` are the check that took the live version
down, as the listing's `down` gives it, on the day whose score set it off. They are
empty on every other row. While a model is down it predicts nothing, so its track
record has no rows until a new version goes live.

From format 6, `tested_<score>` for each of the task's scores: where the live version
trained again with its held-out days, the version as it was tested predicts each day
too, and these are its scores on the day's 1-day hold, beside the live version's. They
show whether training again helps or hurts, on days neither version trained on. They
are empty where the live version is the one that was tested.

From format 3, an options model's track record has a set of columns for each hold:
each score again as `<score>_1d`, `<score>_5d` and `<score>_20d`, and the baseline's as
`baseline_<score>_1d` and so on. Its plain columns repeat the 1-day hold's. A day is
written once its 1-day hold's sell day is in, and its 5 and 20-day columns are empty
until theirs are: 6 and 21 trading days after the day it was predicted.

From format 5, a stock model's track record has a set of columns for each hold too. Every
column it had stays, with the same values, the 1-day hold's: among them `stocks`, how
many stocks the day scored, and `all_gain`, the average gain of every stock with one.
Then, where `<hold>` is `1d`, `5d` or `20d`:

| Columns | |
|---|---|
| `stocks_<hold>` | how many stocks the hold scored |
| `all_gain_<hold>` | the average gain of every stock with one over the hold: what a random pick got |
| `<score>_<hold>` | each score on the hold, loss's three parts among them, and the baseline's as `baseline_<score>_<hold>` |
| `<score>_combined` | **Combined**: `loss`, `up_log_loss`, `beats_log_loss`, `move_pinball`, `auc_up`, `auc_beats` and `acc_up`, each the average of the day's 1, 5 and 20-day ones, beside the same average of the baseline's, as `baseline_<score>_combined` |
| `down_hold` | the hold, in trading days, of the check that took the live version down, beside `down_days` and `down_in_a_row`, as an options model's has it |

The `_1d` columns repeat the plain ones. A day's 5 and 20-day columns are empty until
their results are in, 6 and 21 trading days after the day, and its Combined columns
until its 20-day result is, about a month after the day. The top 10 has no Combined: a
20-day gain and a 1-day gain aren't the same kind of number.

From format 7, the 5-minute model's track record has its 5-minute hold in its plain
columns: `marks`, how many of the day's 5-minute marks the hold scored, `stocks`,
`all_gain`, each score and the baseline's. Then it has each of them again for its other
two holds, ending `_15m` and `_30m`: `loss_15m`, `baseline_loss_15m` and so on. A day's
row has all three holds' from the start, once the day's minutes are in. It has no Combined
and no `tested_<score>`.

From format 12, a home-values model's track record has a row per predicted month,
oldest first, keyed by `month` where the others have `day`. A month's row is added once
its 1-month change is scored: October 2026's in the run on Tue Dec 22, 2026, for
Mon Dec 21, the first after November 2026's values count on Dec 20. Its columns:

| Columns | |
|---|---|
| `month` | the housing market month it predicted from, as `YYYY-MM-01` |
| `version` | the version that predicted it, as the history names it in `attempt` |
| `zips` | how many ZIP codes were scored for the month |
| `loss` | how far the predicted change was from the real one, averaged over those ZIP codes, as a log change |
| `baseline_loss` | the lower of the two simple guesses' losses |
| `no_change_loss`, `carried_loss` | each simple guess's loss |
| the last five again, each ending `_3m`, and again `_12m` | the 3 and 12-month hold's, empty until that hold is scored |

The plain columns are the 1-month hold's. It has no `down_days` or `down_in_a_row`,
since a home-values model is never taken down.

From format 13, an option-pairs model's track record has a row per night, written once
its 20-day hold has a result. Its plain scores are the 20-day hold's. Each comes again
ending `_20d` and `_30d`, and so do `pairs`, how many pairs were graded, and `all_gain`,
what they all made: `top10_right_30d`, `pairs_20d`, `all_gain_30d` and so on. A night's
`_30d` cells fill in 10 trading days after its row is written. It has no Combined.

From format 14, a weather model's track record has a row per scored week, oldest first,
keyed by `week` where the others have `day`. A week's row is added once that week is
over, by the run the Monday night after it ends: the week of Nov 16, 2026 by the run on
Monday night, Nov 23. Its columns:

| Columns | |
|---|---|
| `week` | the week predicted and scored, as its Monday, `YYYY-MM-DD` |
| `version` | the version that predicted it, as the history names it in `attempt` |
| `alerts` | how many flood alerts the 48 states had that week, all together: one for each event in each county or forecast zone |
| `loss` | how far its predicted counts were from the real ones, over the 48 states |
| `baseline_loss` | the lower of the two simple guesses' losses |
| `baseline_usual_loss`, `baseline_last_week_loss` | each simple guess's loss |
| `noaa_loss` | from format 15, NOAA's loss that week, scored the same way as the model's. Empty for a week without NOAA: every week predicted before format 15, and any week NOAA issued no outlook for |

A week predicted but not over yet has no row: the pages find those weeks from the
history, each row's `week` plus 14 days, after the newest scored week. It has no
`down_days` or `down_in_a_row`. In format 15, NOAA issued no outlook for the week of
Nov 23, so its `noaa_loss` is empty:

```
week,version,alerts,loss,baseline_loss,baseline_usual_loss,baseline_last_week_loss,noaa_loss
2026-11-16,20261109_linear-flood-alerts,312,0.981,1.052,1.052,1.204,0.958
2026-11-23,20261109_linear-flood-alerts,268,0.874,0.988,0.988,1.087,
```

Format 14's has no `noaa_loss` column.

From format 16, a refiner model's track record has a row per predicted night, oldest
first. Each pick is bought at the 9:40 AM ask on the next trading day and sold at the
3:40 PM bid 20 trading days later. A night's row is written once that 20-day hold has
sold: by the run on the sell day, about 21 trading days after the night. Its columns:

| Columns | |
|---|---|
| `day` | the night the call was made |
| `version` | the version that made it, as the history names it in `attempt` |
| `picks` | how many picks have a result |
| `acc_up`, `baseline_acc_up` | the share of the night's picks called right, and the share that went up: always up's score |
| `<pick>_chance`, `<pick>_chance_none` | the model's chance the pick goes up, and its no-floods copy's |
| `<pick>_return` | the pick's return, bought at the 9:40 AM ask and sold at the 3:40 PM bid: `0.032` is +3.2%. `refiners5`'s is its five stocks' returns averaged as log returns, then turned back into a return |
| `<pick>_went_up`, `<pick>_right` | `1` or `0`: whether the pick went up, and whether the call was right |
| `<pick>_leaned_up` | `1` where `<pick>_chance` is higher than `<pick>_chance_none`, else `0`: whether the floods pushed the call toward up |

`<pick>` is `VLO`, Valero, then `refiners5`, five refiners averaged: Exxon Mobil,
Chevron, Valero, Marathon Petroleum and Phillips 66. The call is up where
`<pick>_chance` is over 0.5, and down otherwise. The no-floods copy is the same model,
trained with every flood number set to 0. gnn-refinery-floods calls Valero alone, so its
`refiners5` columns are empty. A night not in yet has no row, and no public file lists
those nights. The record has no `down_days` or `down_in_a_row`.

mlp-refinery-floods' row for the night of Fri, May 21, 2027, with made-up values,
written by the run on Wed, Jun 23. It called both picks up. Valero went down and the
five refiners went up, so `acc_up` and `baseline_acc_up` are both 0.5:

```
day,version,picks,acc_up,baseline_acc_up,VLO_chance,VLO_chance_none,VLO_return,VLO_went_up,VLO_right,VLO_leaned_up,refiners5_chance,refiners5_chance_none,refiners5_return,refiners5_went_up,refiners5_right,refiners5_leaned_up
2027-05-21,20270503_mlp-refinery-floods,2,0.5,0.5,0.5612,0.5655,-0.0183,0,0,0,0.5288,0.5301,0.0214,1,1,0
```

From format 20, a chip equipment model's track record has a row per night, oldest first,
with a buy call or without one. A night's row is written by the run on its 3-day sell
day, 4 trading days after the night, and its `_5d` cells fill in 2 trading days later.
From format 21, each row ends with 18 more, its `_20d` cells: nine for the shares, then
nine for the call options. They fill in 21 trading days after the night. Its columns:

| Columns | |
|---|---|
| `day` | the night the call was made |
| `version` | the version that made it, as the history names it in `attempt` |
| `call` | `buy` on a night with a buy call, and empty on one without |
| `stocks` | how many of the four have a gain. One without is left out of the average |
| `call_gain`, `call_wins` | what the four made, averaged, as a share, and `1` where that made money, else `0`. Both are empty on a night without a buy call |
| `baseline_call_gain`, `baseline_call_wins` | the same two, with a buy call or without one |
| the last five again, each ending `_3d`, again `_5d`, and from format 21 again `_20d` | each hold's own. The plain ones repeat the 3-day hold's |
| `<stock>_gain_3d`, `<stock>_gain_5d`, and from format 21 `<stock>_gain_20d` | what each stock made on each hold: `0.0261` is +2.61%. `<stock>` is `AMAT`, `KLAC`, `LRCX` or `TER`. Empty where it has no gain |
| `options_20d` | from format 21, how many of the four call options have a gain. One without is left out of the average |
| `option_gain_20d`, `option_wins_20d` | from format 21, what one call option on each of the four made over the same 20 days, averaged, as a share of what it cost, and `1` where that made money, else `0`. Both are empty on a night without a buy call |
| `baseline_option_gain_20d`, `baseline_option_wins_20d` | from format 21, the same two, with a buy call or without one |
| `<stock>_option_gain_20d` | from format 21, what each stock's call option made: `-1` is all of its cost lost. Empty where it has no gain, as for a stock with no call option that night |

A night's `_5d` cells are empty until its 5-day result is in, as the newest two rows'
are, and its `_20d` cells until its 20-day result is, as the newest 17 rows' are. A night
with no gain for any of the four keeps its row, with no scores, and isn't counted. Now
and then the model says nothing for a night, which then has no row here or in its calls,
below. The record has no `down_days` or `down_in_a_row`.

formula-chip-equipment's rows in format 21 for four nights, with made-up values, as they
are after the run on Fri, May 7, 2027. Apr 1 has a buy call, and the other three have
none. Apr 1 and Apr 7 have a result on every hold, and Apr 29 has no 20-day one yet. May
3's row was written by that run, so it has its 3-day result alone. Teradyne had no call
option on the night of Apr 7, so that night's `options_20d` is 3:

```
day,version,call,stocks,call_gain,call_wins,baseline_call_gain,baseline_call_wins,stocks_3d,call_gain_3d,call_wins_3d,baseline_call_gain_3d,baseline_call_wins_3d,AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,stocks_5d,call_gain_5d,call_wins_5d,baseline_call_gain_5d,baseline_call_wins_5d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d,stocks_20d,call_gain_20d,call_wins_20d,baseline_call_gain_20d,baseline_call_wins_20d,AMAT_gain_20d,KLAC_gain_20d,LRCX_gain_20d,TER_gain_20d,options_20d,option_gain_20d,option_wins_20d,baseline_option_gain_20d,baseline_option_wins_20d,AMAT_option_gain_20d,KLAC_option_gain_20d,LRCX_option_gain_20d,TER_option_gain_20d
2027-04-01,20261228_formula-chip-equipment,buy,4,-0.0179,0,-0.0179,0,4,-0.0179,0,-0.0179,0,-0.0113,-0.0085,-0.0297,-0.0221,4,-0.019525,0,-0.019525,0,-0.0213,-0.0017,-0.0346,-0.0205,4,0.0993,1,0.0993,1,0.1226,0.1162,0.1117,0.0467,4,0.42355,1,0.42355,1,0.5399,0.509,0.4908,0.1545
2027-04-07,20261228_formula-chip-equipment,,4,,,0.0213,1,4,,,0.0213,1,-0.0028,0.0217,0.0497,0.0166,4,,,0.051525,1,0.0302,0.0784,0.0973,0.0002,4,,,0.0572,1,0.0824,0.0963,0.0406,0.0095,3,,,0.3275,1,0.3904,0.4566,0.1355,
2027-04-29,20261228_formula-chip-equipment,,4,,,-0.012175,0,4,,,-0.012175,0,-0.0096,-0.0044,-0.0305,-0.0042,4,,,-0.001525,0,0.0069,0.0063,-0.0341,0.0148,,,,,,,,,,,,,,,,,,
2027-05-03,20261228_formula-chip-equipment,,4,,,-0.0033,0,4,,,-0.0033,0,0.0011,0.0037,-0.0188,0.0008,,,,,,,,,,,,,,,,,,,,,,,,,,,
```

From format 22, a VIX model's track record has a row per night, oldest first, with a call
or without one. A night's row is written once its 5-day result is in, 5 trading days after
the night, and its `_20d` cells fill in 15 trading days later. Its columns:

| Columns | |
|---|---|
| `day` | the night the call was made |
| `version` | the version that made it, as the history names it in `attempt` |
| `close` | where the VIX closed that day |
| `acc_up`, `baseline_acc_up` | the 5-day hold's, below |
| `call_5d` | the 5-day call: `up`, higher than `close`, or `down`. Empty on a night without one |
| `close_5d` | where the VIX closed 5 trading days later |
| `acc_up_5d`, `baseline_acc_up_5d` | `1` where the model was right that night, else `0`, and the same for the baseline |
| the last four again, each ending `_20d` | the same, 20 trading days later |

How to read a hold's cells:

| `close_5d` | `call_5d` | `acc_up_5d` | What it means |
|---|---|---|---|
| empty | empty | empty | not in yet |
| there | empty | empty | no call that night |
| there | there | empty | the VIX closed exactly where it was, so the night doesn't count |
| there | there | `1` or `0` | right or wrong |

`baseline_acc_up_5d` is there only where `acc_up_5d` is. Now and then a model says nothing
for a night, which then has no row here or in its calls, below. The record has no
`down_days` or `down_in_a_row`.

trees-vix's rows for three nights, with made-up values, as they are after the run on Fri,
May 7, 2027. Apr 9's calls were both right. On Apr 29 the VIX closed at 16.05, and 5
trading days later it closed there again. Apr 30's 5-day call was wrong, and its 20-day
result isn't in yet:

```
day,version,close,acc_up,baseline_acc_up,call_5d,close_5d,acc_up_5d,baseline_acc_up_5d,call_20d,close_20d,acc_up_20d,baseline_acc_up_20d
2027-04-09,20270401_trees-vix,17.42,1,0,down,16.80,1,0,down,16.20,1,1
2027-04-29,20270401_trees-vix,16.05,,,up,16.05,,,,,,
2027-04-30,20270401_trees-vix,15.90,0,1,down,16.20,0,1,,,,
```

formula-vix's rows for two of the same nights. It made no call on Apr 9, and it was right
on Apr 30:

```
2027-04-09,20270104_formula-vix,17.42,,,,16.80,,,,16.20,,
2027-04-30,20270104_formula-vix,15.90,1,1,up,16.20,1,1,,,,
```

The pages work out each day's average themselves, over the model's own last
`average_days` rows, so a day it was not running neither counts nor shortens the window.
Loss's three parts are averaged over the same rows, so on a model's page they add up to
its average loss. A hold's columns are averaged over its own latest `average_days` days
with its result in, as the listing's `holds` are, since a longer hold's newest days are
always empty. A home-values model's are averaged over its latest 12 rows, whatever
`average_days` says, and each hold's over its own latest 12 months with its result in.
A weather model's are not worked out from its track record: the pages take its averages
from the listing and its summary, and its trend line from its summary's `trend`. A
refiner model's are worked out from its track record, over its latest 20 rows, but its
row's trend line on `/model` is its summary's `trend`. A chip equipment model's are
worked out over every row so far, whatever `average_days` says: the model's over those
with a buy call, the baseline's over them all, and each hold's over those with its
result in. Its row's trend line is its summary's `trend` too. A VIX model's are worked out
over every row so far as well, each hold's over those with its `acc_up`, the baseline's
over the same ones, and its row's trend line is its summary's `trend`.

An empty cell is a score the day does not have, and is left out of an average rather
than read as zero.

## Signed-in readers: the picks

`GET https://api.jefflevesque.com/v1/private/model?Model=<name>&Report=picks`

An options model's picks, from format 12 a home-values model's predictions, from
format 13 an option-pairs model's pairs, and from format 14 a weather model's
predictions for each state, are served to signed-in readers alone, on a path of their
own, as the [Account API](account.md) serves a reader's subscriptions. From format 16,
so are a refiner model's calls. From format 20, so are a chip equipment model's, and from
format 22, a VIX model's. `/model/<name>/picks` shows the picks, `/model/<name>/zips` the
predictions, `/model/<name>/pairs` the pairs, a weather model's own page, `/model/<name>`,
its predictions for each state, and a refiner model's own page its calls. A chip equipment
model's own page shows its newest call, and a VIX model's its newest night's. Each request
carries the reader's ID token, as a bearer token. A signed-in reader can copy theirs from
Account Settings, under API access:

```
Authorization: Bearer <ID token>
```

From format 3, an options model publishes its picks each night: with no `Ticker`, the
top 10 options for each hold; with `Ticker=<symbol>`, that stock's options, best first,
up to 100 for each hold. A symbol is `AAPL`, or `BRK.B` for a share class, never
`BRK/B`: `^[A-Z]{1,5}(\.[A-Z])?$`. A CSV string with a header row, each hold's rows
together, best first. Each row is one option:

- `day`, the day the picks were made from;
- `hold`, the trading days it is held: 1, 5 or 20;
- `rank`, 1 for the best of its hold;
- `ticker`, its stock, e.g. `BRK.B`;
- `contract`, the option's contract name, which holds spaces but never a comma;
- `call_put`, `C` for a call or `P` for a put;
- `strike`, in dollars;
- `expiry`, the day it expires;
- `buy_on`, the day it is bought, at 9:40 AM, and `sell_on`, the day it is sold, at
  3:40 PM;
- `last_bid` and `last_ask`, its last quotes, in dollars, both sent only to an admin;
- `chance`, the model's chance it makes money, bought at the ask and sold at the bid,
  and `usual_chance`, the usual chance for options like it;
- `gain_low`, `gain_middle` and `gain_high`, the gain the model guesses, low, middle and
  high, as a share of the price paid: `0.12` is 12%.

For everyone but an admin, `last_bid` and `last_ask` are left out, headings and all, not
sent empty, so a script should read columns by name, not by position.

Days are `YYYY-MM-DD`. Each hold's rows are ranked by how far `chance` is above
`usual_chance`. They are the model's guesses, not trading advice.

### A home-values model's predictions

From format 12, the same request answers a home-values model's newest predictions, with
no `Ticker`: `Model=tables-housing&Report=picks`. A CSV string with a header row, one
row per ZIP code, about 30,000, in ZIP code order. The file is rewritten each time the
model predicts a new month. Each row is one ZIP code:

- `day`, the night that made the predictions, as in the history;
- `month`, the housing market month they start from, as `YYYY-MM-01`;
- `zip`, the ZIP code: 5 digits, as text, so `02139` keeps its leading zero;
- `city`, `county`, `metro` and `state`, the housing market's names, any of them empty;
- `value`, the housing market's home value, in dollars;
- `last_change`, how much it changed over the month before, as a share: September to
  October, in a file for October. `0.004` is +0.4%;
- `predicted_1m`, `predicted_3m` and `predicted_12m`, the predicted changes over the
  next 1, 3 and 12 months, as shares: `0.012` is +1.2%. Each is empty for a hold the
  live version doesn't predict.

Many metro names hold a comma, so the file quotes any cell that holds a comma or a
quote, as standard CSV does:

```
day,month,zip,city,county,metro,state,value,last_change,predicted_1m,predicted_3m,predicted_12m
2026-12-21,2026-11-01,02139,Cambridge,Middlesex County,"Boston-Cambridge-Newton, MA-NH",MA,905120,0.0031,0.0042,0.0110,0.0350
2026-12-21,2026-11-01,04945,Jackman,Somerset County,,ME,148210,-0.0012,0.0006,0.0021,0.0118
2026-12-21,2026-11-01,07030,Hoboken,Hudson County,"New York-Newark-Jersey City, NY-NJ-PA",NJ,781430,0.0019,0.0027,0.0079,0.0291
```

Home values: housing market.

### An option-pairs model's pairs

From format 13, the same request answers an option-pairs model's newest pairs, with no
`Ticker`, as for a home-values model: `Model=tables-pairs&Report=picks`. A CSV string
with a header row: the newest night's pairs, one row per stock, about 495. Each row is
one stock's pair, a call and a put with the same strike and expiry, bought together:

- `day`, the day the pairs were made from;
- `rank`, from 1 to 100 among the night's 100 pairs with the smallest gap between the
  buy and sell prices: the 10 best are 1 to 10. Empty for a stock outside the 100;
- `ticker`, its stock, e.g. `BRK.B`;
- `call` and `put`, the two options' contract names, which hold spaces but never a
  comma;
- `strike`, in dollars, and `expiry`, the day both expire;
- `buy_on`, the day both are bought, at 9:40 AM, and `sell_on_20d` and `sell_on_30d`,
  the day both are sold, at 3:40 PM, on the 20 and the 30-day hold;
- `stock_price`, the stock's price, in dollars, sent only to an admin;
- `last_bid` and `last_ask`, the call's and the put's added together, in dollars a
  share, both sent only to an admin. An option is for 100 shares, so one of each costs
  100 times `last_ask`;
- `priced_move` and `usual_move`, the size of an average day's move, up or down, that
  its options are priced for and that the stock usually makes: `0.0343` is 3.43%;
- `chance`, the model's chance that the pair does better than the middle one of the
  night's 100. Empty for a stock outside the 100.

For everyone but an admin, `stock_price`, `last_bid` and `last_ask` are left out,
headings and all, not sent empty, so a script should read columns by name, not by
position. The header and a row without them:

```
day,rank,ticker,call,put,strike,expiry,buy_on,sell_on_20d,sell_on_30d,priced_move,usual_move,chance
2026-12-11,1,MU,MU    270219C00760000,MU    270219P00760000,760.0,2027-02-19,2026-12-14,2027-01-13,2027-01-28,0.0343,0.0424,0.6502
```

The pairs are the same for both holds. They are the model's guesses, not trading advice.

### A weather model's predictions for each state

From format 14, the same request answers a weather model's predictions, with no
`Ticker`, as for a home-values model: `Model=linear-flood-alerts&Report=picks`. A CSV
string with a header row. From format 15, it holds the newest 53 predicted weeks, not
just the newest: one row per week and contiguous state, the newest week first, then by
state. Format 14's holds the newest week alone, one row per contiguous state, 48, sorted
by state. Each row is one state's week:

- `week`, the week it predicts, as its Monday, as in a track record;
- `state`, the state's two letters, e.g. `AL`;
- `usual`, the state's average count for that week of the year, e.g. `6.51`;
- `predicted`, the model's count, e.g. `7.26`;
- `last_week`, the state's count in the newest week over when the week was predicted,
  carried forward, e.g. `17.0`;
- from format 15, `alerts`, the state's actual flood alerts that week: `0` for a state
  with none, and empty for a week not scored yet. The two newest weeks are always
  empty, because a week is predicted before the week before it is over;
- from format 15, `noaa`, NOAA's count for the state that week, e.g. `8.0`;
- from format 15, `noaa_risk`, the strongest area NOAA's outlook marks on any part of
  the state, in NOAA's words. From weakest to strongest: `none`, `heavy precipitation`,
  `flooding possible`, `flooding likely` and `flooding occurring or imminent`. Empty
  means there's no NOAA data that week.

It has no column for how far a state is over its usual: the page works that out from
`predicted` and `usual`.

Days are `YYYY-MM-DD`. Alabama's rows after the run on Monday night, Dec 28, 2026, which
predicts Jan 4 to Jan 10. The week of Jan 4's `last_week` is the week of Dec 21's
`alerts`, the newest week over when it was predicted:

```
week,state,usual,predicted,last_week,alerts,noaa,noaa_risk
2027-01-04,AL,5.9,6.4,9.0,,7.8,heavy precipitation
2026-12-28,AL,6.2,6.9,12.0,,5.2,none
2026-12-21,AL,6.51,7.26,17.0,9,8.0,heavy precipitation
```

Format 14's file has no `alerts`, `noaa` or `noaa_risk`. The prediction made on Monday
night, Dec 14, 2026 is for Dec 21 to Dec 27, and its `last_week` is Dec 7 to Dec 13's
count:

```
week,state,usual,predicted,last_week
2026-12-21,AL,6.51,7.26,17.0
2026-12-21,AR,4.87,5.12,9.0
2026-12-21,AZ,1.36,0.94,0.0
```

They are the model's guesses, not a forecast to act on.

### A refiner model's calls

From format 16, the same request answers a refiner model's calls, with no `Ticker`, as
for a weather model: `Model=mlp-refinery-floods&Report=picks`. A CSV string with a
header row, of its newest 60 predicted nights: the newest night first, and each night's
`VLO` row before its `refiners5` row. Each row is the model's call on one pick, up or
down, from the 9:40 AM ask on the next trading day to the 3:40 PM bid 20 trading days
later:

- `day`, the night the call was made, as in a track record;
- `pick`, `VLO` for Valero, or `refiners5` for five refiners averaged, Exxon Mobil,
  Chevron, Valero, Marathon Petroleum and Phillips 66; and `name`, the pick's name,
  Valero or Five refiners;
- `buy_on`, the day the pick is bought, at the 9:40 AM ask, and `sell_on`, the day it is
  sold, at the 3:40 PM bid;
- `chance`, the model's chance the pick goes up, and `chance_none`, its no-floods
  copy's, each to 4 places. The copy is the same model, trained with every flood number
  set to 0;
- `call`, `up` where `chance` is over 0.5, else `down`;
- `lean`, `up` where `chance` is higher than `chance_none`, so the floods pushed the
  call toward up, else `down`;
- `return`, the pick's return, to 6 places, as a track record gives it, and `went_up`
  and `right`, `true` or `false`, where a track record has `1` or `0`. All three are
  empty until the night is scored, on its sell day, so the newest nights' are always
  empty.

Days are `YYYY-MM-DD`. mlp-refinery-floods' newest night after the run on Wednesday
night, Jun 23, 2027, with made-up values. Neither call is scored yet:

```
day,pick,name,buy_on,sell_on,chance,chance_none,call,lean,return,went_up,right
2027-06-23,VLO,Valero,2027-06-24,2027-07-23,0.6123,0.5601,up,up,,,
2027-06-23,refiners5,Five refiners,2027-06-24,2027-07-23,0.4712,0.4930,down,down,,,
```

They are the model's guesses, not trading advice.

### A chip equipment model's calls

From format 20, the same request answers a chip equipment model's calls, with no
`Ticker`, as for a refiner model: `Model=formula-chip-equipment&Report=picks`. A CSV
string with a header row, of its newest 60 nights, a row per night, the newest first.
Now and then the model says nothing for a night, which then has no row here or in the
track record. Each row is one night's call on the four stocks, the same call for every
hold:

- `day`, the night the call was made, as in a track record;
- `buy_on`, the day a buy call buys the four, at the 9:40 AM ask, and `sell_on_3d`,
  `sell_on_5d` and from format 21 `sell_on_20d`, the days it sells them, at the 3:40 PM
  bid, on the 3, the 5 and the 20-day hold;
- `call`, `buy` for a buy call, and empty on a night without one;
- `AMAT_gain_3d`, `KLAC_gain_3d`, `LRCX_gain_3d` and `TER_gain_3d`, what each stock made
  on the 3-day hold, as a share: `0.0011` is +0.11%;
- `gain_3d`, the average of those four, and `won_3d`, `true` where that made money, else
  `false`, where a track record has `1` or `0`;
- `AMAT_gain_5d`, `KLAC_gain_5d`, `LRCX_gain_5d`, `TER_gain_5d`, `gain_5d` and `won_5d`,
  the same on the 5-day hold.

From format 21, each row has more columns at its end, all for the 20-day hold:

| Columns | |
|---|---|
| `AMAT_gain_20d`, `KLAC_gain_20d`, `LRCX_gain_20d`, `TER_gain_20d`, `gain_20d`, `won_20d` | what the shares made, as on the other two holds |
| `<stock>_option_strike`, `<stock>_option_expiry`, `<stock>_option_last_ask` | each stock's call option that night: its strike, in dollars, the day it expires, and the night's last asking price, in dollars a share, sent only to an admin. One call option is for 100 shares, so at `58.2` it costs $5,820. A stock's three cells stand together, and are empty when it has no call option that night |
| `AMAT_option_gain_20d`, `KLAC_option_gain_20d`, `LRCX_option_gain_20d`, `TER_option_gain_20d` | what each call option made, bought and sold at the same times as the shares, as a share of what it cost: `-1` is all of it lost |
| `option_gain_20d`, `option_won_20d` | the average of those four, and `true` where that made money, else `false` |

For everyone but an admin, the four `<stock>_option_last_ask` columns are left out,
headings and all, not sent empty, so a script should read columns by name, not by
position.

A night without a buy call has its days and its gains too, and from format 21 its call
options, for the baseline. A hold's six columns are empty until the night is scored on it,
on that hold's sell day, so the newest nights' are always empty. What the call options
made comes in on the 20-day hold's sell day.

Days are `YYYY-MM-DD`. formula-chip-equipment's calls in format 21 for four of its 60
nights after the run on Fri, May 7, 2027, with made-up values, and without the
`<stock>_option_last_ask` columns. May 7's is a buy call, not scored yet on any hold. May
3's has its 3-day result alone, Apr 29's its 3 and its 5-day ones, and Apr 7's all three.
Teradyne has no call option on May 7 or on Apr 7, so its cells for one are empty, and Apr
7's `option_gain_20d` is the average of the other three:

```
day,buy_on,sell_on_3d,sell_on_5d,sell_on_20d,call,AMAT_gain_3d,KLAC_gain_3d,LRCX_gain_3d,TER_gain_3d,gain_3d,won_3d,AMAT_gain_5d,KLAC_gain_5d,LRCX_gain_5d,TER_gain_5d,gain_5d,won_5d,AMAT_gain_20d,KLAC_gain_20d,LRCX_gain_20d,TER_gain_20d,gain_20d,won_20d,AMAT_option_strike,AMAT_option_expiry,KLAC_option_strike,KLAC_option_expiry,LRCX_option_strike,LRCX_option_expiry,TER_option_strike,TER_option_expiry,AMAT_option_gain_20d,KLAC_option_gain_20d,LRCX_option_gain_20d,TER_option_gain_20d,option_gain_20d,option_won_20d
2027-05-07,2027-05-10,2027-05-13,2027-05-17,2027-06-08,buy,,,,,,,,,,,,,,,,,,,310,2027-07-16,145,2027-07-16,190,2027-07-16,,,,,,,,
2027-05-03,2027-05-04,2027-05-07,2027-05-11,2027-06-02,,0.0011,0.0037,-0.0188,0.0008,-0.0033,false,,,,,,,,,,,,,310,2027-07-16,145,2027-07-16,190,2027-07-16,112.5,2027-07-16,,,,,,
2027-04-29,2027-04-30,2027-05-05,2027-05-07,2027-05-28,,-0.0096,-0.0044,-0.0305,-0.0042,-0.012175,false,0.0069,0.0063,-0.0341,0.0148,-0.001525,false,,,,,,,300,2027-07-16,145,2027-07-16,195,2027-07-16,112.5,2027-07-16,,,,,,
2027-04-07,2027-04-08,2027-04-13,2027-04-15,2027-05-06,,-0.0028,0.0217,0.0497,0.0166,0.0213,true,0.0302,0.0784,0.0973,0.0002,0.051525,true,0.0824,0.0963,0.0406,0.0095,0.0572,true,280,2027-06-17,130,2027-06-17,175,2027-06-17,,,0.3904,0.4566,0.1355,,0.3275,true
```

They are the model's guesses, not trading advice.

### A VIX model's calls

From format 22, the same request answers a VIX model's calls, with no `Ticker`, as for a
chip equipment model: `Model=trees-vix&Report=picks`. A CSV string with a header row, of
its newest 60 nights, a row per night, the newest first. Now and then a model says nothing
for a night, which then has no row here or in the track record. Each row is one night's
two calls, one for each hold:

- `day`, the night the calls were made, as in a track record;
- `close`, where the VIX closed that day;
- `ends_on_5d`, the day the 5-day hold ends, 5 trading days later;
- `call_5d`, `up` or `down`: whether it says the VIX will close higher on that day than
  `close`;
- `chance_5d`, its chance that the VIX closes higher, even on a night it says down:
  `0.472` is 47.2%;
- `close_5d`, where the VIX closed on that day, and `right_5d`, `true` or `false`, where a
  track record has `1` or `0`. Both are empty until the night is scored on the hold, so
  the newest nights' always are. `right_5d` stays empty where the VIX closed exactly
  where it was;
- `ends_on_20d`, `call_20d`, `chance_20d`, `close_20d` and `right_20d`, the same, 20
  trading days later.

A night without a call has no `call`, `chance` or `right`, but has its days, and its
closes once they're in. formula-vix never has a `chance`.

From format 23, trees-vix's and mlp-vix's calls have four more columns, after the others:

- `size_5d`, how far the VIX is expected to move by the end of the 5-day hold, either way,
  in VIX points: `2.6` is 2.6 points up or down from `close`;
- `moved_5d`, how far it moved, without its sign, empty until the night is scored on the
  hold;
- `size_20d` and `moved_20d`, the same, 20 trading days later.

formula-vix's are empty.

Days are `YYYY-MM-DD`. trees-vix's calls for three of its 60 nights after the run on Fri,
May 7, 2027, with made-up values. May 7's aren't scored yet on either hold, Apr 30's has
its 5-day result alone, and Apr 9's has both:

```
day,close,ends_on_5d,call_5d,chance_5d,close_5d,right_5d,ends_on_20d,call_20d,chance_20d,close_20d,right_20d
2027-05-07,16.20,2027-05-14,up,0.534,,,2027-06-07,down,0.439,,
2027-04-30,15.90,2027-05-07,down,0.472,16.20,false,2027-05-28,up,0.551,,
2027-04-09,17.42,2027-04-16,down,0.398,16.80,true,2027-05-07,down,0.412,16.20,true
```

They are the model's guesses, not trading advice.

### Answers

The private path answers the picks, the predictions, the pairs and the calls alike:

| Status | When |
|---|---|
| 200 | the picks, the predictions, the pairs or the calls, as above, with `Cache-Control: private, no-store`: no cache keeps them |
| 400 | `Report` other than `picks`, a `Ticker` that is not a stock's symbol, or any other parameter |
| 401 | no valid ID token: none, a malformed one, or one past its hour. Most are refused before they reach the API, with `{"message": "Unauthorized", ...}` |
| 404 | a model with no picks, as no stock model has, or a stock it has none for; a chip equipment model or a VIX model before its first call; a refiner model before its first calls; a weather model before its first prediction; an option-pairs model before its first pairs; or a home-values model before its first prediction |

## Errors

| Status | `report` |
|---|---|
| 400 | an object whose `error` says what was wrong with the request: `Model` without `Report`, or the other way round; a `Report` the API does not keep; any other parameter, even a lowercase `model`; or any of them given twice |
| 403 | an object whose `error` says the picks are for signed-in readers: `Report=picks`, which this path answers to no one |
| 404 | an object whose `error` says no model has that name |
| 500 | an object whose `error` says the API itself failed |
| 502 | an object whose `error` says what could not be read: the listing, or a model's report |

A summary, history or track record that has not been published yet is a 502 too, even
for a model the listing names. A 404 means only that no model has that name.

## In the application

- Built by `modelUrl`, in
  [`jsx/import/general/api-url.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/api-url.js),
  which refuses `Model` without `summary`, `history` or `track-record`, the reports the
  pages read, rather than sending it. The picks are built by `modelPicksUrl`, beside it,
  which refuses a `Ticker` that is not a stock's symbol. A home-values model's
  predictions, an option-pairs model's pairs, a weather model's predictions for each
  state and a refiner model's calls are the same request, with no `Ticker`. So are a
  chip equipment model's calls, and a VIX model's.
- Fetched by `loadListing`, `loadSummary`, `loadReport`, `loadOptionPicks`,
  `loadZipPicks`, `loadPairPicks`, `loadStatePicks`, `loadCallPicks`, `loadChipPicks`
  and `loadVixPicks`, in
  [`jsx/import/layout/model/source.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/layout/model/source.js).
  The picks, the predictions, the pairs and the calls are asked as the signed-in
  reader, by `readAsReader` in
  [`jsx/import/general/account-api.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/general/account-api.js),
  which makes no request at all while signed out.
- Read in a web worker,
  [`jsx/import/worker/model/report.js`](https://github.com/jeff1evesque/jefflevesque.com/blob/master/jsx/import/worker/model/report.js),
  which also works out each day's averages, over the listing's `average_days`, or a
  home-values model's over its latest 12 months, and reads a weather model's summary,
  and from format 16 a refiner model's. From format 20 it reads a chip equipment model's
  too, and works out its averages over every scored night, and from format 22 a VIX
  model's. It reads the predictions' quoted cells whole, and keeps each ZIP code as text.
- From format 14, each model's `category` is a badge after its type on its row and its
  page, named as `categories` names it: Finance or Weather. The Category filter, at the
  top of `/model`'s filters, shows or hides each category's models, with how many each
  has. A model with no `category`, or one `categories` doesn't name, has no badge and is
  always shown, and a listing before format 14 has no Category filter.
- A weather model is New until it has 13 scored weeks, and its status counts them,
  "New · week 4 of 13", the 13 read from its summary's `average_days`. Its row says
  "4 weeks so far", and "last 13 weeks" once it has them. Weather alerts, which the
  listing names Alert counts from format 16, is a list of its own, after Home values,
  with no hold picker.
- A weather model's row and page give its loss beside its baseline, from the listing's
  `2w` hold, as every other model's do. Its row's trend line is its summary's `trend`.
  Its page draws the track record week by week, the model's `loss` beside
  `baseline_loss`, and marks the weeks predicted but not over yet, found from the
  history's `week`s, each plus 14 days.
- Its page's table of the states, from the predictions, is for signed-in readers, and
  shows the newest week's rows alone. A signed-out reader sees a line asking them to
  sign in, and no request is made.
- From format 15, a signed-in reader also sees each state's weeks once they're over,
  under that table: what the model predicted beside the state's `alerts`. Counts only,
  with no score for one state: the model's score is the one for all 48 states together.
  A format 14 file, with one week and no `alerts`, shows the table alone.
- The pages show nothing of NOAA's until the summary's `averages.noaa.loss` isn't null,
  whatever the track record and the predictions hold. From then on: a line beside the
  loss, from the summary's `averages.noaa`, its `model_loss` beside its `loss`, "over 3
  weeks" where `weeks` is 3; a line on the chart from the track record's `noaa_loss`;
  NOAA's risk in the table of the states, in NOAA's words, from the predictions'
  `noaa_risk`; and NOAA's count in each state's weeks, from their `noaa`.
- From format 16, Refiner moves is a list of its own, after Option picks and before Home
  values, with no hold picker. The list and both refiner models' pages offer three
  scores: Loss, Up/down AUC and Up/down accuracy. Loss and Up/down AUC show a dash until
  the listing gives them, from format 17, and the list opens on the first score in the
  task's `scores`. A refiner model's row and page give the picked score beside its
  baseline, from the listing: always calling up for `acc_up`, and the same model trained
  without the floods for `loss` and `auc_up`. Its row reads its summary and its track
  record: its trend line is the summary's `trend`, and a comparison of two refiner
  models draws their track records. It is New until it has 20 scored nights, "New · day
  5 of 20". Before its first result, its row and page say when that comes in: 21 trading
  days after its first night, its `started`.
- Each refiner model's page reads its summary, its history and its track record. Its
  pick picker offers the summary's `picks`, where it has more than one, and its score
  card gives the picked pick's figures from `averages.picks`. Attempts by month gives
  each attempt's losses, from the history, and for the live version the days it used,
  from the listing's `live.days` and `live.held_out.days`, since the history counts
  days but lists none. Its track record is drawn night by night, the picked score
  beside its baseline, with the picked pick's call each night. On Up/down accuracy,
  those are the 20-night averages of `acc_up` and `baseline_acc_up`. It marks the
  nights not in yet: the trading days after the track record's newest night, up to the
  newest trading day before today, since no file lists them.
- A refiner model's calls, on its page, are for signed-in readers, and show the newest
  night's rows alone, a row for each pick. A signed-out reader sees a line asking them
  to sign in, and no request is made. Beside them, a card names that night and the days
  its picks are bought, sold and scored, from the calls' `buy_on` and `sell_on`, or from
  the calendar of trading days where there are no calls to read.
- Each refiner model has a bell, on its row and its page, as the other trained models do.
  Its alarm can go off only on a go-live whose `live.held_out` gives a `replaced_loss`,
  which format 16 leaves `null`.
- From format 20, Chip equipment moves is a list of its own, after Refiner moves and
  before Home values. The list and the page offer both scores, `call_gain` first, and the
  holds the listing gives the model: 3 days first, then 5 days, then, from format 21, 20
  days. On the list, 5 and 20 days can't be picked until each has a result. On the page
  they can.
- A chip equipment model's row and page give the picked score on the picked hold beside
  its baseline, from the listing's `holds`. Both read its summary and its track record,
  and neither reads its history. Its trend line is the summary's `trend`, and how many
  of its nights had a buy call is `call_nights`, in `averages.holds`. Its page also
  gives each stock's averages, from the same place, the test on past years, from
  `check`, and what the four made after each night, from the track record.
- It is New until it has 20 nights with a 3-day result, "New · day 5 of 20". Before a
  hold's first result, its row and page say when that comes in: 4 trading days after its
  first night, its `started`, for the 3-day hold, 6 for the 5-day hold and 21 for the
  20-day hold. Until a night with a buy call has a result, they say no buy call is scored
  yet.
- Its newest call, on its page, is for signed-in readers. A signed-out reader sees a
  line asking them to sign in, and no request is made. Its page also names the call's
  night, its buy day and each hold's sell day, from its `buy_on`, `sell_on_3d`,
  `sell_on_5d` and `sell_on_20d`, or from the calendar of trading days where there are no
  calls to read.
- From format 21, its page shows the call options in three places. Under a buy call, a
  signed-in reader sees all four stocks, in the order of the summary's `picks`, each with
  its call option's strike and expiration, from the calls, or that it has none that night.
  An admin also sees what each one costs, from `<stock>_option_last_ask`. The list is left
  out on a night when none of the four has one. On 20 days, a card gives the averages in
  the summary's `options`. The track record's table has a column of
  `baseline_option_gain_20d`. Each is left out where its report has no call options, and
  all three where the listing gives no `20d`.
- It has no bell, as a formula has none. It can't be compared while no other model has
  its task.
- From format 22, VIX moves is a list of its own, after Chip equipment moves and before
  Home values, its rows in the listing's order, not best first: each model's score is over
  its own calls. It has one score, `acc_up`, and two holds, 5 days first, then 20. On the
  list, 20 days can't be picked until it has a result. On a model's page it can.
- A VIX model's row and page give its score on the picked hold beside the baseline's, from
  the listing's `holds`. Both read its summary and its track record, and neither reads its
  history. Its trend line is the summary's `trend`, and formula-vix's count, "9 calls in
  81 nights", is `call_nights` and `days`, in `averages.holds`.
- A comparison of VIX models counts only the nights when every model in it made a call
  that has a result on the hold, worked out from their track records. On the same nights
  the baseline is the same for each, so it's one line. "On past years", under the chart,
  is from each summary's `check`: `shared` where formula-vix is one of them, and every
  night where it isn't.
- Its page also draws its track record night by night, from `track-record`, and "Before it
  started", from `check.holds`.
- It is New until it has 20 nights with a 5-day result, "New · day 5 of 20". Before a
  hold's first result, its row and page say when that comes in: 5 trading days after its
  first night, its `started`, for the 5-day hold, and 20 for the 20-day hold. Until a call
  has a result, they say no call is scored yet.
- Its newest night's calls, on its page, are for signed-in readers. A signed-out reader
  sees a line asking them to sign in, and no request is made. Its page also names the day
  each hold ends, from the calls' `ends_on_5d` and `ends_on_20d`, or from the calendar of
  trading days where there are no calls to read.
- From format 23, trees-vix's and mlp-vix's pages give each hold's expected move under its
  call, "Expected move: about 3.0 points, either way.", from the calls' `size_5d` and
  `size_20d`, to a tenth of a point. Once a night is scored on the hold, its score card says
  how far that was off, "Expected move off by 1.2 pts on average. Always guessing the usual
  move: off by 1.5 pts.", from `size_miss` and `usual_size_miss`. formula-vix's page, and a
  page before format 23, have neither.
- It has no bell: a bell says a new version was ahead of the one before it, and that isn't
  measured here.

## Try it

<swagger-ui src="openapi/model.json"/>
