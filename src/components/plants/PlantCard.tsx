import Link from "next/link";
import { Sprout } from "lucide-react";

type Props = { plant: { id: string; nickname: string; commonName: string | null; scientificName: string | null; roomName: string | null; coverImageId: string | null } };

export function PlantCard({ plant }: Props) {
  return (
    <Link href={`/plants/${plant.id}`} className="block h-full drop-shadow-md">
      <div className="plant-tag h-full text-center">
        {plant.coverImageId ? (
          // Private, per-user images: the framework's shared optimizer must not cache them.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/images/${plant.coverImageId}`} alt="" className="mb-3 aspect-square w-full rounded-control object-cover" />
        ) : (
          <div className="mb-3 flex aspect-square w-full items-center justify-center rounded-control bg-sprout/50">
            <Sprout className="h-10 w-10 text-leaf" aria-hidden="true" />
          </div>
        )}
        <h3 className="text-lg font-bold break-words">{plant.nickname}</h3>
        {plant.scientificName ? <p className="text-sm italic text-muted break-words">{plant.scientificName}</p> : plant.commonName ? <p className="text-sm text-muted break-words">{plant.commonName}</p> : null}
        {plant.roomName ? <p className="mt-1 text-sm text-muted break-words">{plant.roomName}</p> : null}
      </div>
    </Link>
  );
}
