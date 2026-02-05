import express from 'express';
import { log, loggerMiddleware } from './logger.js';
import { type Request, type Response } from 'express';

const app = express();
app.use(express.json());

// --- [จุดสำคัญ 1] ใส่ Access Log Middleware ไว้บนสุด ---
app.use(loggerMiddleware);

app.get('/', (req: Request, res: Response) => {
  res.send('Hello World!');
});

app.get('/logger', (req: Request, res: Response) => {
  res.send('Hello Logger!');
});

const MOCK_USER = { id: 101, username: 'admin', role: 'admin' };

app.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (username === 'admin' && password === '1234') {
    req.log.info({ 
      type: 'AUTH',           // ใส่ Type ให้ชัด
      event: 'LOGIN_SUCCESS', 
      userId: 101,
      clientIp: req.ip,       // สำคัญมาก: ใครเป็นคนเข้า?
      userAgent: req.headers['user-agent'] // เข้าผ่านเครื่องไหน?
    }, 'User identification verified');
    
    res.json({ message: 'Welcome' });
  } else {
    req.log.warn({ 
      type: 'AUTH',
      event: 'LOGIN_FAILURE', 
      attemptedUser: username,
      clientIp: req.ip,
      reason: 'wrong_password' // บอกเหตุผลที่พลาด
    }, 'Unauthorized access attempt');
    
    res.status(401).json({ message: 'Fail' });
  }
});

// Route นี้เรียกแล้วพังแน่นอน
app.get('/broken', (req, res) => {
  // จำลองว่า Database พัง
  throw new Error('Connection to database timed out!');
});

// 🛡️ Global Error Handler (ต้องวางไว้ล่างสุด ก่อน app.listen)
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  // 🚨 Error Log: เก็บ Stack Trace ทั้งหมด
  req.log.error({ 
    event: 'system_error',
    err: {
        message: err.message,
        stack: err.stack // สำคัญมาก! บอกบรรทัดที่พัง
    }
  }, 'System crashed');
  
  res.status(500).json({ error: 'Internal Server Error' });
});

// --- [จุดสำคัญ 3] Error Middleware (ต้องอยู่ล่างสุดเสมอ) ---
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  // บันทึก Error พร้อม Stack Trace
  req.log.error({ err }, 'Something went wrong inside the app');
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = 3000;
app.listen(PORT, () => {
  // ใช้ log.info แทน console.log
  log.info(`Server running on port ${PORT}`);
  console.log(`[server]: Server is running at http://localhost:${PORT}`);
});