import express from 'express';
import router from './router.js';
 
export const app = express();

app.use(express.json());
app.use('/kolel/phone', router);

const port = 3008;
app.listen(port, () => {
    console.log(`example yemot-router2 running on port ${port}`);
});
