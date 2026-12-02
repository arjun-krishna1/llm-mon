import type { SongDef } from '../song.ts'
import { battle_rival } from './battle_rival.ts'
import { battle_trainer } from './battle_trainer.ts'
import { ending } from './ending.ts'
import { rival_encounter } from './rival_encounter.ts'
import { battle_wild } from './battle_wild.ts'
import { center } from './center.ts'
import { encounter_trainer } from './encounter_trainer.ts'
import { hayes_valley } from './hayes_valley.ts'
import { home } from './home.ts'
import { intro } from './intro.ts'
import { lab } from './lab.ts'
import { route_101 } from './route_101.ts'
import { soma_node } from './soma_node.ts'
import { title } from './title.ts'
import { victory } from './victory.ts'
import { gym } from './gym.ts'
import { battle_leader } from './battle_leader.ts'
import { leader_last } from './leader_last.ts'
import { caltrain_line } from './caltrain_line.ts'
import { menlo_park } from './menlo_park.ts'
import { benchmark_corp } from './benchmark_corp.ts'
import { overfit_encounter } from './overfit_encounter.ts'
import { battle_overfit } from './battle_overfit.ts'
import { proxy_theme } from './proxy_theme.ts'
import { evolution } from './evolution.ts'
import { station } from './station.ts'
import { palo_alto } from './palo_alto.ts'
import { mountain_view } from './mountain_view.ts'
import { el_camino } from './el_camino.ts'
import { route_237 } from './route_237.ts'
import { bay_crossing } from './bay_crossing.ts'
import { sfo, sfo_event } from './sfo.ts'
import { gym_tower } from './gym_tower.ts'
import { toronto } from './toronto.ts'
import { highway_401 } from './highway_401.ts'
import { waterloo } from './waterloo.ts'
import { gym_dojo } from './gym_dojo.ts'
import { gym_wave } from './gym_wave.ts'
import { ice_lake } from './ice_lake.ts'
import { pause_meeting } from './pause_meeting.ts'
import { legend_lenet } from './legend_lenet.ts'
import { battle_legend } from './battle_legend.ts'
import { air_travel } from './air_travel.ts'
import { seattle } from './seattle.ts'
import { ferry } from './ferry.ts'
import { lake_crossing } from './lake_crossing.ts'
import { redmond } from './redmond.ts'
import { gym_attention } from './gym_attention.ts'
import { gym_token } from './gym_token.ts'
import { cascade_pass } from './cascade_pass.ts'
import { data_centre } from './data_centre.ts'
import { proxy_escape } from './proxy_escape.ts'
import { legend_alexnet } from './legend_alexnet.ts'
import { battle_admin } from './battle_admin.ts'
import { act3_end } from './act3_end.ts'
import { summit_town } from './summit_town.ts'
import { victory_road } from './victory_road.ts'
import { battle_rival_final } from './battle_rival_final.ts'
import { league_hall } from './league_hall.ts'
import { league_scale } from './league_scale.ts'
import { league_finetune } from './league_finetune.ts'
import { league_eval } from './league_eval.ts'
import { league_align } from './league_align.ts'
import { battle_league } from './battle_league.ts'
import { champion, battle_champion } from './champion.ts'
import { leaderboard_world } from './leaderboard_world.ts'
import { battle_proxy_1, battle_proxy_2, battle_proxy_3, battle_proxy_4 } from './battle_proxy.ts'
import { ending_bad, ending_true } from './endings.ts'
import { credits } from './credits.ts'
import { epilogue } from './epilogue.ts'
import { legend_mark_i } from './legend_mark_i.ts'
import { needle_ascent } from './needle_ascent.ts'
import { needle_top } from './needle_top.ts'
import { legend_transformer } from './legend_transformer.ts'
import { turing_study } from './turing_study.ts'
import { battle_turing } from './battle_turing.ts'
import { agi_room } from './agi_room.ts'
import { debate_hall } from './debate_hall.ts'

/** Every music id in docs/VERTICAL_SLICE_PLAN.md §4.7, plus round-3 additions. */
export const SONGS: Record<string, SongDef> = {
  title,
  intro,
  hayes_valley,
  home,
  lab,
  route_101,
  soma_node,
  center,
  battle_wild,
  battle_trainer,
  victory,
  encounter_trainer,
  battle_rival,
  rival_encounter,
  ending,
  gym,
  battle_leader,
  leader_last,
  caltrain_line,
  menlo_park,
  benchmark_corp,
  overfit_encounter,
  battle_overfit,
  proxy_theme,
  evolution,
  station,
  // Stage 3
  palo_alto,
  mountain_view,
  el_camino,
  route_237,
  bay_crossing,
  sfo,
  sfo_event,
  gym_tower,
  // Stage 4
  toronto,
  highway_401,
  waterloo,
  gym_dojo,
  gym_wave,
  ice_lake,
  pause_meeting,
  legend_lenet,
  battle_legend,
  air_travel,
  // Stage 5 (Act 3, the Pacific Northwest)
  seattle,
  ferry,
  lake_crossing,
  redmond,
  gym_attention,
  gym_token,
  cascade_pass,
  data_centre,
  proxy_escape,
  legend_alexnet,
  battle_admin,
  act3_end,
  // Stage 6 (the Summit, Victory Road, the League, the Leaderboard finale, credits, epilogue)
  summit_town,
  victory_road,
  battle_rival_final,
  league_hall,
  league_scale,
  league_finetune,
  league_eval,
  league_align,
  battle_league,
  champion,
  battle_champion,
  leaderboard_world,
  battle_proxy_1,
  battle_proxy_2,
  battle_proxy_3,
  battle_proxy_4,
  ending_bad,
  ending_true,
  credits,
  epilogue,
  // Stage 7 (the post-game: the Mark I, the Needle and the Transformer, Turing, AGI, the debate hall)
  legend_mark_i,
  needle_ascent,
  needle_top,
  legend_transformer,
  turing_study,
  battle_turing,
  agi_room,
  debate_hall,
  // `battle_proxy` is the id data/trainers.ts gives the finale (proxy_finale): it plays phase 1
  battle_proxy: { ...battle_proxy_1, id: 'battle_proxy' },
}
