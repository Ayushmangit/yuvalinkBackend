import router from '@adonisjs/core/services/router'
import AuthController from '#controllers/auth_controller'
import IncidentsController from '#controllers/incidents_controller'
import TasksController from '#controllers/tasks_controller'
import TaskCrudsController from '#controllers/task_cruds_controller'
import AssignedVolunteersController from '#controllers/assigned_volunteers_controller'
import MessagesController from '#controllers/messages_controller'
import NewsController from '#controllers/news_controller'
import { middleware } from './kernel.js'

router
  .group(() => {
    router.get('/', [AuthController, 'index']).use([middleware.auth(), middleware.admin()])
    router
      .get('/pending-volunteers', [AuthController, 'pendingVolunteers'])
      .use([middleware.auth(), middleware.admin()])
    router
      .patch('/volunteers/:id/verify', [AuthController, 'verifyVolunteer'])
      .use([middleware.auth(), middleware.admin()])
    router.post('/register', [AuthController, 'register'])
    router.post('/login', [AuthController, 'login'])
    router.get('/me', [AuthController, 'me']).use(middleware.auth())
    router.patch('/availability', [AuthController, 'updateAvailability']).use(middleware.auth())
    router.patch('/onboarding', [AuthController, 'updateOnboarding']).use(middleware.auth())
    router.get('/activity', [AuthController, 'activity']).use(middleware.auth())
    router.post('/logout', [AuthController, 'logout']).use(middleware.auth())
    router.get('/test-hash', async () => {
      return 'OK'
    })
  })
  .prefix('/auth')

router.get('/news', [NewsController, 'index']).use(middleware.auth())

router
  .group(() => {
    router.get('/incidents', [IncidentsController, 'index'])
    router.post('/incidents', [IncidentsController, 'store']).use(middleware.admin())
    router.patch('/incidents/:id/resolve', [IncidentsController, 'resolve']).use(middleware.admin())
    router.get('/incidents/:id/messages', [MessagesController, 'index'])
    router.post('/incidents/:id/messages', [MessagesController, 'store'])
  })
  .use(middleware.auth())

router
  .group(() => {
    router.get('/tasks', [TasksController, 'index'])
    router.get('/tasks/pending', [TasksController, 'pending'])
    router.post('/tasks/pending/accept', [TasksController, 'acceptPending'])
    router.post('/tasks/pending/decline', [TasksController, 'declinePending'])
    router.patch('/tasks/:id/progress', [TasksController, 'updateProgress'])
    router.get('/tasks/assigned-volunteers', [AssignedVolunteersController, 'index'])
    router
      .post('/tasks/assigned-volunteers', [AssignedVolunteersController, 'store'])
      .use(middleware.admin())
    router
      .delete('/tasks/assigned-volunteers/:id', [AssignedVolunteersController, 'destroy'])
      .use(middleware.admin())
    router.patch('/tasks/:id/accept', [TasksController, 'accept'])
    router.patch('/tasks/:id/decline', [TasksController, 'decline'])
  })
  .use(middleware.auth())

router
  .group(() => {
    router.get('/tasks', [TaskCrudsController, 'index'])
    router.post('/tasks', [TaskCrudsController, 'store'])
    router.patch('/tasks/:id', [TaskCrudsController, 'update'])
    router.delete('/tasks/:id', [TaskCrudsController, 'destroy'])
  })
  .prefix('/admin')
  .use([middleware.auth(), middleware.admin()])
