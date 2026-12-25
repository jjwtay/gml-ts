/** The names of the elements that members of a collection are in. */
import { GML32_NAMESPACE, GML_NAMESPACE, isWfs } from "../namespaces.js";

/** Members of application schemas that take the place of `gml:featureMember`. */
const OTHER_MEMBERS = new Set(["cityObjectMember", "featureMember", "hasMember", "member"]);

interface ElementName {
  readonly name: string;
  readonly namespace: string;
}

/** Whether an element has members in it by its name alone, in GML of `namespaces` or a WFS. */
export function isMemberName(
  { name, namespace }: ElementName,
  namespaces: readonly string[] = [GML_NAMESPACE, GML32_NAMESPACE],
): boolean {
  return namespaces.includes(namespace)
    ? name === "featureMember" || name === "featureMembers"
    : isWfs(namespace) && name === "member";
}

/** Whether an element of another schema has members in it when all that is in it are features. */
export function isOtherMemberName({ name }: ElementName): boolean {
  return OTHER_MEMBERS.has(name);
}

/** Whether an element is a collection by its name alone, also without members. */
export function isCollectionName({ name }: ElementName): boolean {
  return name.endsWith("FeatureCollection");
}
