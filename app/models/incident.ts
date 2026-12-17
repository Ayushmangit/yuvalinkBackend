import { DateTime } from 'luxon'
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import * as relations from '@adonisjs/lucid/types/relations'
import AssignedVolunteer from './assign_volunteer.js'
import Task from './task.js'
import Message from './message.js'

export default class Incident extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare description: string

  @column()
  declare city: string

  @column()
  declare status: boolean

  @column()
  declare severity: string

  @column()
  declare latitude: number | null

  @column()
  declare longitude: number | null

  @column.dateTime()
  declare resolvedAt: DateTime | null

  @hasMany(() => AssignedVolunteer)
  declare assignedVolunteers: relations.HasMany<typeof AssignedVolunteer>

  @hasMany(() => Task)
  declare tasks: relations.HasMany<typeof Task>

  @hasMany(() => Message)
  declare messages: relations.HasMany<typeof Message>

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime
}
