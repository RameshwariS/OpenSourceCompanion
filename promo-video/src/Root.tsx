import { Composition, Still } from 'remotion';
import { Film } from './Film';
import { Thumbnail } from './Thumbnail';
import { CUTS, FPS, s } from './theme';

const film = { component: Film, fps: FPS, durationInFrames: s(CUTS.end) };
export const Root = () => (
  <>
    <Composition id="Landscape" width={1920} height={1080} {...film} />
    <Composition id="Vertical" width={1080} height={1920} {...film} />
    <Still id="Thumbnail" component={Thumbnail} width={1280} height={720} />
  </>
);
