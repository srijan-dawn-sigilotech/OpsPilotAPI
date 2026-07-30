import { Injectable, MessageEvent, OnModuleDestroy } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

interface UserConnection {
    subject: Subject<MessageEvent>;
    heartbeat: NodeJS.Timeout;
}

@Injectable()
export class NotificationsStreamService implements OnModuleDestroy {}