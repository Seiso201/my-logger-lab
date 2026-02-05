import { join } from 'path';
import pino from 'pino';
import { pinoHttp } from 'pino-http';

// 1. สร้างตัว Logger หลัก
// export const log = pino({
//   level: 'info', // เก็บระดับ info ขึ้นไป
//   // ใน Production เราจะเอา transport ออกเพื่อให้มันพ่น JSON เพียวๆ
//   // แต่ตอนฝึก ถ้าอยากอ่านง่ายให้ uncomment บรรทัดล่างนี้ได้
//   // transport: { target: 'pino-pretty' } 
// });

// สร้างปลายทางที่จะเก็บ Log (แยกประเภทไฟล์ตามที่คุณสงสัยตะกี้ได้เลย!)
const logFile = (name: string) => join('logs', `${name}.log`);

const transport = pino.transport({
  targets: [
    // 1. เก็บ Error Log (เฉพาะ Level 50 ขึ้นไป)
    {
      target: 'pino-roll',
      level: 'error', 
      options: { 
        file: logFile('error'),
        frequency: 'daily',
        dateFormat: 'yyyy-MM-dd',
        limit: { count: 30 },
        mkdir: true 
      }
    },
    // 2. เก็บ Auth Log (เราจะใช้ระดับ 'warn' หรือ level 40 แทน)
    {
      target: 'pino-roll',
      level: 'warn',
      options: { 
        file: logFile('auth'),
        frequency: 'daily',
        dateFormat: 'yyyy-MM-dd',
        limit: { count: 30 },
        mkdir: true 
      }
    },
    // 3. เก็บ Access Log และทั้งหมด (ทุกอย่างรวมกัน)
    {
      target: 'pino-roll',
      level: 'info',
      options: { 
        file: logFile('access'),
        frequency: 'daily',
        dateFormat: 'yyyy-MM-dd',
        limit: { count: 30 },
        mkdir: true 
      }
    },
    // 4. แสดงผลที่หน้าจอ Terminal (เพื่อให้เราเห็นตอนรันสดๆ)
    {
      target: 'pino-pretty',
      level: 'info',
      options: { colorize: true }
    }
  ]
});

export const log = pino(transport);

// 2. สร้าง Middleware สำหรับ Express (Access Log)
export const loggerMiddleware = pinoHttp({
  logger: log,
  // Custom Log ให้ดูง่ายขึ้น (Optional)
  serializers: {
    req: (req) => ({ method: req.method, url: req.url }),
    res: (res) => ({ statusCode: res.statusCode }),
  },
});
