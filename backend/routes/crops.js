import { Router } from 'express'
import { getCropDiseases, getCropGuidance, listCrops } from '../controllers/crops-controller.js'

const router = Router()

router.get('/', listCrops)
router.get('/:id/guidance', getCropGuidance)
router.get('/:id/tips', getCropGuidance)
router.get('/:id/diseases', getCropDiseases)

export default router
