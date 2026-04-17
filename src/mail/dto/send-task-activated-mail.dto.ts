export class SendTaskActivatedMailDto {
    taskName: string;
    operatorName?: string;
    mailTo?: string;
    companyName: string;
    runbookName: string;
    stageName: string;
}