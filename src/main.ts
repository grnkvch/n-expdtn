import Phaser from 'phaser'
import {PolarScene} from './view/scene'

new Phaser.Game({
  type: Phaser.CANVAS, parent: 'world',
  scale: { mode: Phaser.Scale.RESIZE },
  backgroundColor:'#455976',
  scene: PolarScene
})
