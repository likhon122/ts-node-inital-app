import { Router } from 'express';
import { TRouteModules } from './routes.types';
import userRoutes from '../modules/users/user.routes';

const router = Router();

const routeModules: TRouteModules = [
  {
    path: '/users',
    route: userRoutes,
  },
];

routeModules.forEach(route => router.use(route.path, route.route));

export default router;
