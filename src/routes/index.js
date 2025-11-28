import {productRouter} from './product.routes.js';
import {teamRouter} from './team.routes.js';

export const registerRoutes = (app) => {
  app.use('/products', productRouter);
  app.use('/teams', teamRouter); 
}