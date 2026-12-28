import { Router } from 'express'
import {
  adminCreateCareTip,
  adminCreateCrop,
  adminCreateDisease,
  adminDeleteCareTip,
  adminDeleteCrop,
  adminDeleteDisease,
  adminGetStats,
  adminGetSettings,
  adminUpdateSettings,
  adminListCareTips,
  adminListCrops,
  adminListDiseases,
  adminListUsers,
  adminUpdateCareTip,
  adminUpdateCrop,
  adminUpdateDisease,
  adminUpdateUserStatus,
} from '../controllers/admin-controller.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

const router = Router()

router.use(requireAuth, requireAdmin)

router.get('/crops', adminListCrops)
router.post('/crops', adminCreateCrop)
router.put('/crops/:id', adminUpdateCrop)
router.delete('/crops/:id', adminDeleteCrop)

router.get('/diseases', adminListDiseases)
router.post('/diseases', adminCreateDisease)
router.put('/diseases/:id', adminUpdateDisease)
router.delete('/diseases/:id', adminDeleteDisease)

router.get('/care-tips', adminListCareTips)
router.post('/care-tips', adminCreateCareTip)
router.put('/care-tips/:id', adminUpdateCareTip)
router.delete('/care-tips/:id', adminDeleteCareTip)
router.get('/tips', adminListCareTips)
router.post('/tips', adminCreateCareTip)
router.put('/tips/:id', adminUpdateCareTip)
router.delete('/tips/:id', adminDeleteCareTip)

router.get('/users', adminListUsers)
router.patch('/users/:id/status', adminUpdateUserStatus)

router.get('/stats', adminGetStats)
router.get('/settings', adminGetSettings)
router.put('/settings', adminUpdateSettings)

export default router
