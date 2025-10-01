"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MediaFile = exports.MediaCategory = void 0;
const typeorm_1 = require("typeorm");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const ticket_entity_1 = require("./ticket.entity");
var MediaCategory;
(function (MediaCategory) {
    MediaCategory["ISSUE_PHOTO"] = "ISSUE_PHOTO";
    MediaCategory["ISSUE_VIDEO"] = "ISSUE_VIDEO";
    MediaCategory["BEFORE_PHOTO"] = "BEFORE_PHOTO";
    MediaCategory["AFTER_PHOTO"] = "AFTER_PHOTO";
    MediaCategory["BEFORE_VIDEO"] = "BEFORE_VIDEO";
    MediaCategory["AFTER_VIDEO"] = "AFTER_VIDEO";
    MediaCategory["DOCUMENT"] = "DOCUMENT";
})(MediaCategory || (exports.MediaCategory = MediaCategory = {}));
let MediaFile = class MediaFile {
};
exports.MediaFile = MediaFile;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Media file unique identifier' }),
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], MediaFile.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Original filename' }),
    (0, typeorm_1.Column)({ name: 'original_filename', type: 'varchar', length: 255 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MediaFile.prototype, "originalFilename", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Server storage path' }),
    (0, typeorm_1.Column)({ name: 'storage_path', type: 'varchar', length: 500 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MediaFile.prototype, "storagePath", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'MIME type' }),
    (0, typeorm_1.Column)({ name: 'mime_type', type: 'varchar', length: 100 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MediaFile.prototype, "mimeType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'File size in bytes' }),
    (0, typeorm_1.Column)({ name: 'file_size', type: 'bigint' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], MediaFile.prototype, "fileSize", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: MediaCategory, description: 'Media file category' }),
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: MediaCategory,
    }),
    (0, class_validator_1.IsEnum)(MediaCategory),
    __metadata("design:type", String)
], MediaFile.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'ID of user who uploaded the file' }),
    (0, typeorm_1.Column)({ name: 'uploaded_by', type: 'varchar', length: 36 }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MediaFile.prototype, "uploadedBy", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Associated ticket ID', required: false }),
    (0, typeorm_1.Column)({ name: 'ticket_id', type: 'varchar', length: 36, nullable: true }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], MediaFile.prototype, "ticketId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'File metadata (dimensions, duration, etc.)', required: false }),
    (0, typeorm_1.Column)({ type: 'json', nullable: true }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Object)
], MediaFile.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ticket_entity_1.Ticket, (ticket) => ticket.mediaFiles, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'ticket_id' }),
    __metadata("design:type", ticket_entity_1.Ticket)
], MediaFile.prototype, "ticket", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Upload timestamp' }),
    (0, typeorm_1.CreateDateColumn)({ name: 'created_at' }),
    __metadata("design:type", Date)
], MediaFile.prototype, "createdAt", void 0);
exports.MediaFile = MediaFile = __decorate([
    (0, typeorm_1.Entity)('media_files')
], MediaFile);
//# sourceMappingURL=media-file.entity.js.map