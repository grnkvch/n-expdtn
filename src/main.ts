import Phaser from 'phaser'
import '@fontsource-variable/manrope/index.css'
import '@fontsource/oswald/latin-700.css'
import './ui/style.css'
import {PolarScene} from './view/scene'
import {Session} from './session'

const session=new Session()
new Phaser.Game({
  type: Phaser.CANVAS, parent: 'world',
  scale: { mode: Phaser.Scale.RESIZE },
  backgroundColor:'#455976',
  scene: new PolarScene(session)
})
