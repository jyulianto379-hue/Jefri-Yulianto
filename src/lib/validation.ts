import blueprint from '../../firebase-blueprint.json';

const listingProps = blueprint.entities.Listing.properties;
const orderProps = blueprint.entities.Order.properties;
const userPublicProps = blueprint.entities.UserPublicProfile.properties;
const userPrivateProps = blueprint.entities.UserPrivateInfo.properties;
const chatMsgProps = blueprint.entities.ChatMessage.properties;

export const VALID_ID_REGEX = new RegExp(
  userPublicProps.uid.pattern,
);

export const FIELD_LIMITS = {
  displayName: {
    min: userPublicProps.displayName.minLength,
    max: userPublicProps.displayName.maxLength,
  },
  whatsappMax: userPrivateProps.whatsapp.maxLength,
  postalCodeMax: userPrivateProps.postalCode.maxLength,
  pickupNoteMax: userPrivateProps.defaultPickupNote.maxLength,
  listingTitle: {
    min: listingProps.title.minLength,
    max: listingProps.title.maxLength,
  },
  listingDescription: {
    min: listingProps.description.minLength,
    max: listingProps.description.maxLength,
  },
  listingImageMax: listingProps.imageUrl.maxLength,
  orderPhone: {
    min: orderProps.buyerPhone.minLength,
    max: orderProps.buyerPhone.maxLength,
  },
  orderCity: {
    min: orderProps.city.minLength,
    max: orderProps.city.maxLength,
  },
  orderPostalCode: {
    min: orderProps.postalCode.minLength,
    max: orderProps.postalCode.maxLength,
  },
  orderNoteMax: orderProps.note.maxLength,
  chatText: {
    min: chatMsgProps.text.minLength,
    max: chatMsgProps.text.maxLength,
  },
} as const;

export function formatEuro(amount: number): string {
  return new Intl.NumberFormat('sk-SK', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatRelativeDate(date: Date | null): string {
  if (!date) return 'Baru saja';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const maxSide = 840;
        let width = img.width;
        let height = img.height;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal memproses gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        if (dataUrl.length > FIELD_LIMITS.listingImageMax) {
          const smallerUrl = canvas.toDataURL('image/jpeg', 0.55);
          if (smallerUrl.length > FIELD_LIMITS.listingImageMax) {
            reject(
              new Error(
                'Ukuran gambar terlalu besar setelah dikompresi. Pilih gambar yang lebih kecil.',
              ),
            );
            return;
          }
          resolve(smallerUrl);
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
