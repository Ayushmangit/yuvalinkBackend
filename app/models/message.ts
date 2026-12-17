import { DateTime } from 'luxon'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import * as relations from '@adonisjs/lucid/types/relations'
import Incident from './incident.js'
import User from './user.js'

export default class Message extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare incidentId: number

  @column()
  declare userId: number

  @column()
  declare senderName: string

  @column()
  declare senderRole: string

  @column()
  declare body: string

  @column()
  declare isUrgent: boolean

  @belongsTo(() => Incident)
  declare incident: relations.BelongsTo<typeof Incident>

  @belongsTo(() => User)
  declare user: relations.BelongsTo<typeof User>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
